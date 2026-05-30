import { z } from "zod";
import { getOpenAI, OPENAI_MODEL } from "@/lib/openai";
import { SERVICE_TYPE_LABELS, type ServiceType } from "@/lib/types";

export const estimateRequestSchema = z.object({
  serviceType: z
    .enum([
      "painting",
      "tree_care",
      "landscaping",
      "roofing",
      "cleaning",
      "general_contracting",
      "other",
    ])
    .default("other"),
  jobDescription: z.string().min(3, "Describe the job in a few words.").max(2000),
  customerName: z.string().max(200).optional(),
  squareFootage: z.number().positive().optional(),
});

export type EstimateRequest = z.infer<typeof estimateRequestSchema>;

export interface GeneratedEstimate {
  title: string;
  scopeOfWork: string;
  lineItems: { description: string; quantity: number; unitPrice: number }[];
  notes: string;
  source: "openai" | "heuristic";
}

const SYSTEM_PROMPT = `You are an expert estimator for small home-service businesses (painting, tree care, landscaping, roofing, cleaning, general contracting).
Given a short job description, produce a professional, realistic estimate.
Return STRICT JSON matching this TypeScript type with no commentary:
{
  "title": string,            // short estimate title
  "scopeOfWork": string,      // 2-4 sentence professional scope of work
  "lineItems": { "description": string, "quantity": number, "unitPrice": number }[],
  "notes": string             // optional caveats/assumptions, may be empty
}
Use realistic US market pricing. Prefer 2-5 line items. Quantities are whole numbers or simple decimals. Do not include tax (handled separately).`;

/** Generate an estimate draft, using OpenAI when available. */
export async function generateEstimateDraft(
  input: EstimateRequest,
): Promise<GeneratedEstimate> {
  const openai = getOpenAI();
  if (openai) {
    try {
      const userPrompt = [
        `Service type: ${SERVICE_TYPE_LABELS[input.serviceType]}`,
        input.customerName ? `Customer: ${input.customerName}` : null,
        input.squareFootage ? `Approx size: ${input.squareFootage} sq ft` : null,
        `Job description: ${input.jobDescription}`,
      ]
        .filter(Boolean)
        .join("\n");

      const completion = await openai.chat.completions.create({
        model: OPENAI_MODEL,
        temperature: 0.4,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: userPrompt },
        ],
      });

      const raw = completion.choices[0]?.message?.content;
      if (raw) {
        const parsed = parseModelEstimate(raw);
        if (parsed) return { ...parsed, source: "openai" };
      }
    } catch (err) {
      // Fall through to heuristic on any API/parse error.
      console.error("OpenAI estimate generation failed, using heuristic:", err);
    }
  }
  return { ...heuristicEstimate(input), source: "heuristic" };
}

const modelEstimateSchema = z.object({
  title: z.string().min(1),
  scopeOfWork: z.string().min(1),
  lineItems: z
    .array(
      z.object({
        description: z.string().min(1),
        quantity: z.coerce.number().positive(),
        unitPrice: z.coerce.number().nonnegative(),
      }),
    )
    .min(1),
  notes: z.string().default(""),
});

function parseModelEstimate(raw: string): Omit<GeneratedEstimate, "source"> | null {
  try {
    const json = JSON.parse(raw);
    const result = modelEstimateSchema.safeParse(json);
    if (!result.success) return null;
    return {
      title: result.data.title,
      scopeOfWork: result.data.scopeOfWork,
      lineItems: result.data.lineItems,
      notes: result.data.notes,
    };
  } catch {
    return null;
  }
}

/**
 * Deterministic heuristic estimate generator. Provides genuinely useful output
 * (sensible scope + priced line items) when no OpenAI key is configured.
 */
export function heuristicEstimate(
  input: EstimateRequest,
): Omit<GeneratedEstimate, "source"> {
  const label = SERVICE_TYPE_LABELS[input.serviceType];
  const desc = input.jobDescription.trim();
  const size = input.squareFootage;

  const templates: Record<
    ServiceType,
    { scope: string; items: { description: string; quantity: number; unitPrice: number }[] }
  > = {
    painting: {
      scope:
        "Protect surrounding surfaces and landscaping, prep all surfaces (scrape, sand, patch, and caulk as needed), prime bare or repaired areas, and apply two finish coats of premium paint. Clean up and haul away all debris on completion.",
      items: [
        { description: "Surface preparation & masking", quantity: 1, unitPrice: 450 },
        {
          description: size ? "Painting labor & materials (per sq ft)" : "Painting labor & materials",
          quantity: size ?? 1,
          unitPrice: size ? 2.75 : 2200,
        },
        { description: "Trim, doors & detail work", quantity: 1, unitPrice: 600 },
      ],
    },
    tree_care: {
      scope:
        "Assess site access and hazards, perform controlled removal/pruning using industry-standard rigging, chip and haul all debris, and rake the work area clean. Stump grinding available as an add-on.",
      items: [
        { description: "Tree removal / pruning labor", quantity: 1, unitPrice: 1400 },
        { description: "Debris chipping & haul-off", quantity: 1, unitPrice: 400 },
        { description: "Stump grinding", quantity: 1, unitPrice: 350 },
      ],
    },
    landscaping: {
      scope:
        "Clear and prepare the area, install plantings/hardscape per the agreed design, amend soil and apply mulch, and complete a full site cleanup. Includes initial watering and care instructions.",
      items: [
        { description: "Site prep & grading", quantity: 1, unitPrice: 700 },
        { description: "Plantings & materials", quantity: 1, unitPrice: 1500 },
        { description: "Mulch, edging & finishing", quantity: 1, unitPrice: 500 },
      ],
    },
    roofing: {
      scope:
        "Tear off existing roofing as needed, inspect and repair decking, install underlayment and flashing, and install new roofing material per manufacturer specs. Includes full cleanup and magnetic nail sweep.",
      items: [
        { description: "Tear-off & disposal", quantity: 1, unitPrice: 1800 },
        {
          description: size ? "Roofing material & install (per sq ft)" : "Roofing material & installation",
          quantity: size ?? 1,
          unitPrice: size ? 6.5 : 7500,
        },
        { description: "Flashing & underlayment", quantity: 1, unitPrice: 950 },
      ],
    },
    cleaning: {
      scope:
        "Complete detailed cleaning of all agreed areas including surfaces, fixtures, floors, and high-touch points using professional-grade supplies. Final walkthrough to confirm satisfaction.",
      items: [
        { description: "Deep cleaning labor", quantity: 1, unitPrice: 320 },
        { description: "Supplies & equipment", quantity: 1, unitPrice: 80 },
      ],
    },
    general_contracting: {
      scope:
        "Coordinate trades and materials, perform the agreed scope to code, manage permits and inspections as required, and deliver a clean, finished result. Progress updates provided throughout.",
      items: [
        { description: "Labor", quantity: 1, unitPrice: 2500 },
        { description: "Materials", quantity: 1, unitPrice: 1800 },
        { description: "Project management & permits", quantity: 1, unitPrice: 600 },
      ],
    },
    other: {
      scope:
        "Perform the requested work to a professional standard, including preparation, execution, and full cleanup. Scope and pricing to be confirmed after an on-site assessment.",
      items: [
        { description: "Labor", quantity: 1, unitPrice: 800 },
        { description: "Materials", quantity: 1, unitPrice: 400 },
      ],
    },
  };

  const t = templates[input.serviceType] ?? templates.other;
  const titleSnippet = desc.length > 48 ? `${desc.slice(0, 45)}...` : desc;

  return {
    title: `${label} — ${titleSnippet}`,
    scopeOfWork: `${t.scope}\n\nProject details: ${desc}`,
    lineItems: t.items,
    notes:
      "Estimate generated from a heuristic template (no OpenAI key configured). " +
      "Pricing is indicative and should be confirmed after an on-site assessment.",
  };
}

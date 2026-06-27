import type { Tables } from "@/lib/database.types";
import { regionForCountry, type LeadBucket } from "@/lib/constants";

type Lead = Tables<"leads">;
type Template = Tables<"templates">;

/** Preferred template language for a lead's market. */
export function languageForCountry(
  country: string | null | undefined,
): "en" | "fr" | "ar" {
  const region = regionForCountry(country);
  if (region === "GCC") return "ar"; // bilingual AR/EN
  if ((country ?? "").trim().toLowerCase().startsWith("fr")) return "fr";
  if ((country ?? "").trim().toLowerCase() === "france") return "fr";
  return "en";
}

/** Best template name for a lead: outdated copy for real sites, else no-website in the local language. */
export function pickTemplateName(lead: Lead): string {
  if ((lead.lead_bucket as LeadBucket) === "has_website") {
    return "outdated_website_en";
  }
  return `no_website_${languageForCountry(lead.country)}`;
}

/** Fill placeholders with the lead's data. [Your Name] is left for the user. */
export function fillTemplate(body: string, lead: Lead): string {
  return body
    .replaceAll("[Business Name]", lead.business_name ?? "")
    .replaceAll("[City]", lead.city ?? "your area")
    .replaceAll("[Category]", lead.category ?? "business")
    .replaceAll("[Website]", lead.website ?? "");
}

/** Resolve + fill the best template for a lead, given the loaded set. */
export function renderForLead(
  lead: Lead,
  templates: Template[],
  templateName?: string,
): string {
  const name = templateName ?? pickTemplateName(lead);
  const tpl =
    templates.find((t) => t.name === name) ??
    templates.find((t) => t.name === "no_website_en");
  if (!tpl?.body) return "";
  return fillTemplate(tpl.body, lead);
}

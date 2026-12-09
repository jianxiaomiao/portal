// Add Vite PDF URL imports here only after the owner approves a public copy.
type PublicDocument = 'backendResume' | 'fullstackResume' | 'portfolio'
export const publicBlueprintFiles: Readonly<Record<PublicDocument, string | null>> = {
  backendResume: null,
  fullstackResume: null,
  portfolio: null,
}

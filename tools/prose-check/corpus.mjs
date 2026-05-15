// CORPUS sidebar stub.
//
// The original implementation shipped a frozen reference distribution
// derived from the maintainer's private corpus. The public version omits
// that data so users can construct their own. See:
//   skills/clear-copy/references/corpus-construction.md
//   skills/clear-copy-marketing/references/corpus-construction.md
//
// The verdict logic does not depend on CORPUS. It is consulted only when
// the optional INCLUDE_CORPUS=1 environment variable is set, and falsy
// values are handled gracefully by format.mjs.
//
// To enable the sidebar, replace this file with a CORPUS object matching
// the shape consumed by formatReport's _corpusSidebar function:
//   { generatedAt: 'YYYY-MM-DD',
//     human: { sentMean: { min, max, median }, sentStdev: {...}, ... },
//     ai:    { sentMean: { min, max, median }, sentStdev: {...}, ... } }

export const CORPUS = null;

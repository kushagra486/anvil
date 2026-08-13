// This file is a template. The values below are placeholders in source control —
// the deploy workflow (.github/workflows/deploy.yml) replaces them at build time
// using the repo's own name/owner and the SIGNUP_TOKEN secret.
//
// IMPORTANT: once deployed, the token IS visible to anyone who views the live
// site's source or network requests. It should be a fine-grained personal access
// token scoped ONLY to "Issues: write" on this one repository — nothing else.
// See README.md for how to create and rotate it.
window.ANVIL_GITHUB = {
  owner: "__GITHUB_OWNER__",
  repo: "__GITHUB_REPO__",
  token: "__SIGNUP_TOKEN__",
};

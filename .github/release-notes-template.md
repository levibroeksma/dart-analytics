<!--
Release notes template. The release job fills it for every version tag;
rules: docs/architecture/03-Engineering-Workflow.md § Versioning and Releases.

{{key}} is replaced with a value. {{#key}} … {{/key}} is kept only when
key has a value, so a release without decisions has no Decisions heading.
This comment is stripped before the notes are published.

Keys:
  version      0.158.0
  previous     0.157.0 (empty for the first release)
  date         merge date of the releasing PR, YYYY-MM-DD
  bump         major | minor | patch
  reason       why that bump, e.g. "feat title, ships app/src"
  pr           the releasing PR as "#1464 feat(gotcha): Gotcha V1"
  summary      the PR body's "## Summary" section, else its first paragraph
  changes      the PR body's "## Changes" section
  decisions    one line per decision record added since previous: "- D0586 Title"
  database     one line per migration or seed file added since previous
  also         one line per merge since previous that did not release itself
  compare      link to the diff from previous to version
-->
## {{version}} · {{date}}

{{summary}}

**{{bump}}**: {{reason}} · {{pr}}

{{#changes}}
### Changes

{{changes}}
{{/changes}}
{{#decisions}}
### Decisions recorded

{{decisions}}
{{/decisions}}
{{#database}}
### Database

Applied to production by the deploy that follows this merge.

{{database}}
{{/database}}
{{#also}}
### Also merged since {{previous}}

These merges changed nothing that ships, so they have no version of their own.

{{also}}
{{/also}}
{{#compare}}
**Full diff:** {{compare}}
{{/compare}}

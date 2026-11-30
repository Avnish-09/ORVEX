# ORVEX — Career Intelligence Cockpit

## Design review status

This is the critique and design brief for the next Figma iteration. The existing Figma file remains intact. The Figma MCP account hit its Starter-plan call limit before this iteration could be inspected or authored, so the revised frames below are proposals, not completed Figma screens. Dashboard implementation is intentionally paused until those frames are available for review.

Existing file: [ORVEX Career Development Platform](https://www.figma.com/design/d1ghMWehMoDoHkYvvDnSiU)

## Critique of the current dashboard

The first dashboard direction is a conventional app shell with a four-up statistic row, repeated rounded panels, and a prominent blue action panel. It is tidy, but its hierarchy describes dashboard metrics instead of helping a student decide what to do. The same card language makes profile, learning, projects, opportunities, and applications feel like interchangeable widgets.

- **Four statistic cards:** removed. Counts without a clear decision behind them consume the first viewport and imply analytics are the product.
- **Repeated card grids:** removed. Each workflow gets a layout suited to its content: a trajectory diagram, a ranked action, a reading-list-like roadmap, a portfolio ledger, and a compact application register.
- **Generic AI dashboard cues:** removed. No glowing assistant orb, invented “AI score,” generic match percentages, or chatbot as the visual centerpiece. Career Twin is an explainable profile model with visible evidence and gaps.
- **Excessive containers and rounding:** reduced. Use open page sections, hairline rules, labels, and one or two contained areas only where focus is useful. Small corner radii are reserved for controls and compact tags.
- **Decorative gradients and blobs:** removed. Alabaster and Parchment remain quiet grounds; Oxford Royal Blue establishes the main hierarchy; Burnished Gold is a sparse marker for a chosen direction or next action.
- **Fake analytics:** removed. Never render fabricated streaks, readiness scores, activity counts, or live opportunities. Empty states say what data is missing and provide a real action to add it.
- **Repeated section templates:** removed. Overview, learning, projects, opportunities, and applications receive distinct information compositions while sharing typography, tokens, and navigation.
- **Clipped or low-contrast primary action:** the earlier Figma frame needed contrast and spacing correction. The new action should be a legible editorial callout with a clearly distinct button, not text inside a large undifferentiated blue block.

## Workflow model

The dashboard represents a real loop, not a collection of metrics:

`Career goal → evidence-backed current profile (Career Twin) → one next action → skill practice / project evidence → explainable opportunity fit → application follow-through → updated profile`

The interface must distinguish **self-reported** skills from **evidenced** skills, preserve unknown values as unknown, and explain why a recommendation was selected. A Next Best Action is selected from actual profile gaps, unfinished roadmap steps, or application follow-ups. If there is insufficient student data, the first-time experience asks for one useful input instead of manufacturing a recommendation.

## Revised compositions

### Returning student — desktop, 1440 px

1. **Quiet frame:** slim brand and navigation rail; main canvas begins at a generous left edge. A compact header shows the current date/context and profile control. No greeting banner or KPI strip.
2. **Career trajectory — signature section:** large editorial question, “What should I do next?” A horizontal trajectory runs from the student's chosen role through “you are here” to the next milestone. Nodes represent real profile evidence and roadmap outcomes, not percentages. One open annotation explains the single current gap and links to its source evidence.
3. **Next Best Action — deliberate interruption:** a narrow Oxford Blue action strip offset against the trajectory, accented with a small gold rule. It states the action, why now, estimated effort only when the product can calculate it, and a direct “Continue” control. No gradient, glass card, or AI badge.
4. **Career Twin — evidence ledger:** an asymmetric two-column section. Left: role target and concise “known / still unknown” profile summary. Right: skills grouped as evidenced, self-reported, and to develop, with evidence links. Avoid an overall score.
5. **Learning roadmap — sequence, not tiles:** a vertical ordered path with completed, current, and upcoming steps. The current step gets emphasis; future steps stay typographic and compact. Progress derives from saved completion records.
6. **Projects and portfolio — proof spread:** one featured project row with evidence/status and a quieter list of other projects; a single “Add project evidence” action. Empty state offers a starter brief without claiming project completion.
7. **Opportunity intelligence — shortlist:** source-backed opportunity rows with role, location/remote eligibility, deadline, and “why it fits” evidence. Missing feed gets an explicit connect/configure empty state.
8. **Application activity — register:** compact chronological table/list with employer, role, stage, last action, and follow-up. No invented activity graph. The page closes with a clear follow-up action, not another promotional card.

### Returning student — mobile, 390 px

- Use a single reading column and bottom navigation; keep the trajectory as a vertical sequence with a visible current-position marker.
- Show the current Next Best Action immediately after the goal and current-position line. Keep its action button full-width and high contrast.
- Convert Career Twin into a short evidence ledger with expandable skill groups; do not shrink desktop columns into tiny cards.
- Roadmap is a vertical timeline; projects and opportunity matches are distinct compact rows; applications are a chronological activity list.
- Apply progressive disclosure to secondary evidence and filters. No horizontal KPI carousel and no nested card stack.

### First-time student — desktop, 1440 px

- Keep the same shell and visual identity, but replace the returning trajectory with an open, calm setup composition.
- Lead with “Where do you want to go?” and a role/career exploration entry point. A secondary path lets students start from their degree or interests.
- Explain the Career Twin as a profile built from student-provided goals, skills, and evidence; show a small labeled example structure only if explicitly marked as an illustration, never as the user's data.
- Present a short sequence of real setup steps: choose a direction, add education, assess skills. Indicate “not started” without progress percentages.
- Primary action: explore career paths. Account creation is requested only when the student saves a direction or personal work.

### First-time student — mobile, 390 px

- Single-column welcome and one prominent exploration action.
- Present the setup steps as a short numbered list; one question per step and save-and-return behavior after sign-in.
- Avoid charts, empty metric panels, and a simulated populated dashboard. Empty means the student has not supplied data yet.

## Identity and interaction

- Retain established tokens: Alabaster `#FAF8F5`, Parchment `#F0EDE6`, Oxford Royal Blue `#0F2557`, Burnished Gold `#C59B27`, Deep Ink `#181C24`; Plus Jakarta Sans headings; Inter body.
- Use editorial scale, asymmetric columns, generous whitespace, precise rules, and selective translucent treatment for one focused summary area at most.
- Motion is purposeful: short opacity/position entrance for the trajectory and restrained state transitions on completion. Respect reduced motion; no perpetual animation, tilt, parallax, particle field, or animated gradient.
- Desktop and mobile are separately composed, not just scaled. The trajectory, recommendation, evidence, and action hierarchy remain intact at both sizes.

## Comparison

| Current direction | Revised direction |
|---|---|
| Four statistic cards lead | Student's goal, position, and next decision lead |
| Same rounded card treatment repeated | Distinct compositions matched to each workflow |
| Large blue CTA panel blends into dashboard | Single high-contrast action with reason and direct continuation |
| Generic dashboard metrics | Evidence-backed trajectory and activity records |
| Implied AI scoring | Explainable Career Twin with unknowns and evidence states |
| Desktop frame considered primary | Desktop and mobile each receive an intentional composition |

## Distinctive identity check

The revised identity is recognizable through its career trajectory as the page's organizing spine, an editorial question instead of a greeting/KPI banner, and an evidence ledger connecting goals to action. Oxford Blue and Burnished Gold serve information hierarchy rather than decoration. A section's meaning determines its layout, so the product cannot be mistaken for a generic four-card AI dashboard.

## Figma handoff gate

Before React dashboard implementation, create and review four frames in the existing Figma file: returning desktop, returning mobile, first-time desktop, first-time mobile. Keep the existing foundations and original screens; add a clearly named “Cockpit redesign” page and include this old/new critique beside the frames. Figma authoring is currently blocked by the account's Starter-plan MCP rate limit. Resume once Figma calls are available or the account limit is raised, then visually inspect all four frames and verify the existing tokens before handing off to React.

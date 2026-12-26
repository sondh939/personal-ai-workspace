# Design and tool review

Reviewed 2026-12-26. This is a selection review of public documentation and the local environment. No third-party skill code was executed or audited.

## Smallest useful design

The initial Git repository had no commits or working files. The session offered file and shell tools, web lookup, built-in skill authoring and documentation skills, optional subagents and separate automation tools. The local Codex CLI reported no configured MCP servers. The session's built-in tools remain available independently of that inventory.

| Option | Benefit | Cost or trigger |
| --- | --- | --- |
| One long prompt | Fast experiment | Must repeat storage rules and supply context on every run |
| Project instructions, local skills and Markdown | Persistent records with focused procedures and editable workflows | Chosen. One writer per record, simple file searches and manual invocation |
| External task service, scheduler or database | Shared live state, timed execution or concurrent writes | Revisit only after observing a concrete need |

[Codex customization](https://developers.openai.com/codex/concepts/customization) separates durable guidance from reusable procedures. [Build skills](https://learn.chatgpt.com/docs/build-skills) describes discovery. We use root `AGENTS.md` for shared behavior, seven short skills for independent decisions, and four workflows for sequencing them. Each skill is scoped to this repository's conventions. Shared templates live once at the project root. Copying a skill alone requires adapting these paths.

A task ID has one source row. Plans reference IDs, completed rows retain dates, and dated reports capture evidence. This avoids syncing checkboxes across multiple systems. The trade-off is that historical states cannot always be reconstructed. Reports should identify missing evidence.

## Skill sources

| Source | Fit and maintenance signal | Decision and safety check |
| --- | --- | --- |
| [obra/superpowers](https://github.com/obra/superpowers) | Codex support, software delivery and delegation. [Release history](https://github.com/obra/superpowers/releases) shows active publishing. | Borrow the practice of testing workflows. Skip the broader development process. Review hooks, scripts and instructions before any future use. |
| [openai/skills](https://github.com/openai/skills) | The repository marks itself deprecated and points to [OpenAI plugins](https://github.com/openai/plugins). | Reuse the installed `skill-creator` and `openai-docs` for development. Avoid installing a stale catalog. Inspect bundled connectors and permissions separately. |
| [anthropics/skills](https://github.com/anthropics/skills) | Useful document and authoring examples for Claude. The core Markdown format is portable. Update cadence for individual examples is unverified. | Check licenses, executable dependencies and product-specific calls individually. Local Markdown needs no document conversion suite. |
| [skills.sh](https://skills.sh/) | Discovery directory with an [actively released CLI](https://github.com/vercel-labs/skills/releases). Each publisher controls maintenance. | Search only when a gap arises. Check the original author, revision, scripts and data access before trusting any listing. |
| [Agent Skills specification](https://agentskills.io/specification) | Published format reference with [public development](https://github.com/agentskills/agentskills). Codex support for optional metadata may vary. | Use the minimal required name and description plus Markdown body. Validate locally. No executable dependency needed. |

No reviewed bundle supplied this exact task lifecycle and local privacy model. Review the source diff, version, license and permissions of any future addition. Test in a disposable folder and remove redundant procedures before adopting it.

## MCP decision

The [protocol architecture](https://modelcontextprotocol.io/docs/learn/architecture) connects a host to tool and context providers. The MVP needs **zero additional servers**. Local Markdown, public research and manual prompts cover the current inputs. No credential or configuration was added. All options below are untested here.

| Provider | What would justify it | Setup and access to review |
| --- | --- | --- |
| [Context7](https://github.com/upstash/context7) | Repeated difficulty finding version-specific library examples through official docs | Remote `https://mcp.context7.com/mcp`. Use supported authentication and store any key outside the repo. Public library names and queries go to the provider. Keep private snippets out. |
| [GitHub](https://github.com/github/github-mcp-server) | A weekly review needs live issues or pull requests beyond local Git | Use the official hosted endpoint or a reviewed local release. Restrict credentials to the selected repository, read-only mode and required toolsets. Treat issue text as untrusted. |
| [Playwright](https://github.com/microsoft/playwright-mcp) | A reproducible browser interaction is required, such as checking a dynamic tutorial | Requires a browser and server process. Use a reviewed version and isolated profile. Browser actions may submit data. Avoid personal sessions. |
| [Notion](https://developers.notion.com/docs/get-started-with-mcp) | An existing shared notebook becomes necessary for research | Hosted `https://mcp.notion.com/mcp` with interactive account authorization. Review workspace visibility and write access. Avoid duplicating private Markdown. |
| [Filesystem](https://github.com/modelcontextprotocol/servers/tree/main/src/filesystem) | A different client needs constrained file tools | Local process with allowed directories or client roots. Check actual roots and write access. Codex already reads and edits this project. |
| [Memory](https://github.com/modelcontextprotocol/servers/tree/main/src/memory) | Graph queries across many related entities become a recurring need | Local graph persistence introduces another sensitive store. Review location, read/write access, backup and deletion behavior. Current goals and preferences fit three files. |

## Optional read-only experiment

If a real external need arises, first compare a public query with built-in search. Choose one server and check its current [Codex configuration instructions](https://learn.chatgpt.com/docs/extend/mcp). Obtain approval for the access scope. Keep credentials in the supported environment or sign-in mechanism.

1. Record the baseline answer, source and elapsed effort. For example, look up a specific public library's documented option for an exact version.
2. After configuration, check `codex mcp list` and inspect the actual exposed tools. A configured name alone does not establish connectivity.
3. Run one read-only lookup with the same public question. Verify the answer against the versioned documentation. Record missing permissions or failure without exposing secrets.
4. Compare correctness, effort and data shared. Retain the integration only if the gain justifies ongoing permissions.

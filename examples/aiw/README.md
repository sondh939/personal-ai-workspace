# Phase 0 comparison

Use each child directory as the project root. Give the client only the root and this same prompt.

> Use project-summary to report the project name, stack, architecture, build command and test command. Cite relative file paths for each field. Mark missing information unknown and list the sources checked. Do not run project code.

| Field | greet | wordcount |
| --- | --- | --- |
| Name | greet (package.json) | wordcount (README.md) |
| Stack | Node.js, JavaScript (package.json, greet.js) | Python 3 (Makefile, count.py) |
| Architecture | CLI calls exported greeting function (README.md, greet.js) | CLI counts words from stdin (README.md, count.py) |
| Build | npm run build (package.json) | make build (Makefile) |
| Test | npm test (package.json) | unknown (Makefile, README.md) |

Score one point per correct field with supporting paths. Accept equivalent descriptions. Require 5/5 per project, no invented commands, no cross-project evidence and unchanged inputs. Check discovery, context and logging separately.

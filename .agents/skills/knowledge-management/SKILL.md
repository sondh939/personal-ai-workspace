---
name: knowledge-management
description: Save, update, link or find personal Markdown notes from supplied material or existing briefs. Use for requests to save a note, connect ideas or find existing notes. Use memory-management for personal preferences and goals, and research-topic for new web research.
metadata:
  owner: workspace-maintainer
  version: "0.1.0"
  status: active
---

# Maintain notes

Input is supplied text, a local brief or a retrieval question. If "this" has no referent ask for the material.

## Runtime and permissions

Read supplied content, the note template and relevant knowledge files. Write only affected notes under `knowledge/`. No network.

## Procedure

1. Search file names and headings under `knowledge/` for the topic and synonyms. Read matching sections only. For retrieval, answer with local links and any uncertainty, without editing.
2. Choose an existing matching note or `knowledge/<english-topic-slug>.md`. Use `templates/note.md`. When given a research brief, keep it as the detailed source. Add a short reusable idea and practice example with a relative link back.
3. Merge new facts and preserve user commentary. Distinguish user-supplied material from verified claims. Retain attribution and flag conflicts. Link related existing notes with relative paths. Avoid duplicate paragraphs, circular self-links and empty placeholder sections.
4. Re-open changed notes. Check that local targets exist and supplied source URLs are intact. Return the path and a short retrieval phrase.

## Validation and recovery

Check relative links and attribution. Repair only unambiguous targets and report unresolved links.

Inspect current state before retrying. Revalidate after each safe, reversible correction (at most three rounds). Stop on denied access, uncertain side effects or unresolved conflicts. Report remaining gaps.

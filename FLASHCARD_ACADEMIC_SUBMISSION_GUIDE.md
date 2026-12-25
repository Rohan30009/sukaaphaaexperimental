# Flashcard Academic Submission Guide

This guide enables non-engineering academic team members to author flashcard banks for new subjects (Economy, Geography, History, Assam History, Environment, Science & Technology, etc.) without modifying application code.

## Required Files per Subject
1. `data/flashcards/<subject>.json` — Concept flashcards array (`cards`).
2. `data/flashcards/<subject>-relationships.json` — Microtopic/module relationship graph.
3. `data/flashcards/<subject>-question-mappings.json` — Question-to-card deterministic mappings.

## Example Concept Flashcard Record
```json
{
  "card_id": "FC-POL-M001-001",
  "subject": "Polity & Governance",
  "subject_code": "POL",
  "parent_topic_id": "POL-T01",
  "microtopic_id": "POL-M001",
  "child_concept_id": null,
  "card_category": "core_concept",
  "front": "What is the core constitutional principle of Constitutionalism?",
  "back": "Government authority is derived from and limited by a fundamental law (Constitution).",
  "explanation": "Prevents arbitrary exercise of power via Rule of Law and Separation of Powers.",
  "recall_module_id": "POL-M001",
  "related_question_ids": [],
  "difficulty": "easy",
  "further_reading": "Refer to the relevant provisions of the Constitution of India.",
  "verification_status": "verified",
  "content_version": "1.0.0",
  "exam_eligibility": ["UPSC", "APSC", "CDSE", "CAPF"]
}
```

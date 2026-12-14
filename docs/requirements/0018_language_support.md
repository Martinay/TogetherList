---
id: REQ-0018
status: Implemented
type: Functional
priority: P1
source: user request
created: 2026-03-21
updated: 2026-05-02
links:
  adr: []
  requirements: []
tags: [i18n, localization]
---

# REQ-0018: Language Support

## Context

The system needs to support multiple languages to cater to a global user base. The default language should be English, but users should be able to access the application in various other languages.
The languages to be supported are: English, Arabic, Hindi, Spanish, French, Bengali, Portuguese, Indonesian, Russian, German, Japanese, Turkish, Vietnamese, Italian, Polish, Ukrainian, Dutch, Greek, Hungarian, Swedish, and Czech.

## Requirement (EARS)

**Pattern:** Ubiquitous

**Statement:**  
The system shall support the presentation of the user interface in the following languages: English (default), Arabic, Hindi, Spanish, French, Bengali, Portuguese, Indonesian, Russian, German, Japanese, Turkish, Vietnamese, Italian, Polish, Ukrainian, Dutch, Greek, Hungarian, Swedish, and Czech.

The system shall automatically detect and display the application in the user's preferred browser language if supported. If the browser language is not supported or not detectable, the system shall default to English.

The system shall allow users to manually change the display language, and this selection shall be stored in local storage, overriding any browser-level language preferences.

## Rationale

Supporting multiple languages increases the accessibility and potential user base of the application. Providing an English default ensures a broad baseline usability.

## Acceptance Criteria

- Given a user accessing the application with a supported browser language preference
- When the user loads the application for the first time
- Then the user interface shall be displayed in the preferred browser language

- Given a user accessing the application with an unsupported browser language preference
- When the user loads the application for the first time
- Then the user interface shall be displayed in English by default

- Given a user who has manually selected a language
- When the user selects the language
- Then the user interface shall immediately update to the selected language, AND the selection shall be saved in local storage

- Given a user returning to the application who previously selected a language
- When the user loads the application
- Then the user interface shall be displayed in the language saved in local storage, regardless of the browser language preference

- Given a new UI message authored in any supported locale
- When the catalog change is checked in CI
- Then missing or empty translations and inconsistent interpolation variables shall fail validation for the affected locales

## Verification

- Method: Test | Demonstration
- Evidence: WebdriverIO scenarios verify translated content, language switching, persistence and browser language detection. The [localization gate](../localization.md) checks catalog and source coverage.

## Dependencies and Relationships

- Impacted components or subsystems: Frontend UI components, language resource files (e.g., locales).

## Notes

None.

### Implementation Details
- The language selection interface was redesigned to include a searchable dropdown menu to make it easier for users to find their language from the list of 21 supported languages.
- The application name "TogetherList" is preserved in all 21 catalogs. Translation wording and layout require human review.

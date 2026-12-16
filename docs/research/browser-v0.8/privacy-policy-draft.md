# PARENO Browser privacy policy — draft for publisher review

Status: draft, 2026-12-16. Applies only to the current local-first browser extension candidate. Not a hosted/public policy and not a representation that publication is approved. Publisher legal identity, support contact and effective date must be confirmed before publication.

## Purpose and data handling
PARENO Browser provides local reading assistance and vocabulary learning. Automatic reading currently targets English with Simplified Chinese hints. Selected text, visible article text and optional context entered in the dictionary panel are processed on the device for lookup and annotation. The extension accesses a page when the user requests a reading action or enables automatic reading for that site's HTTPS origin. It does not intentionally transmit page text, lookup terms or learning records to an application server. It does not include an account service, advertising, or analytics in the reviewed candidate.

## Data retained locally
Chrome extension storage holds language/reading preferences, enabled website origins, setup progress, explicitly saved selected text, vocabulary familiarity feedback, and optional imported bilingual and study-list resources. IndexedDB stores other explicitly imported dictionaries and their local indices. Optional parallel reading and portable settings features process user-provided text/settings locally. The ordinary article text scanned for automatic annotation is not saved as reading history. Diagnostic reports are generated only on request and contain allowlisted status, build, counts and timing, not webpage text, URLs, titles, account identifiers or terms. Exported files remain under the user's control.

## Permissions and controls
activeTab enables user-triggered page reading and selected-text lookup; scripting inserts or removes local annotations; storage retains the local data described above; sidePanel provides dictionary and learning controls. The optional HTTPS host pattern enables the user to select a particular supported website. Automatic access is requested for the chosen origin, not automatically granted to all websites. The extension records enabled origins to maintain user-selected reading settings. Disable on this site or the site access settings to remove that site's automatic access. Restore original text to remove current page annotations. Local voices only are requested for speech; if none is available, speech is unavailable.

## Sharing, retention and removal
There is no developer-operated collection endpoint in this candidate. Local records persist until removed, replaced or extension storage is cleared/uninstalled. Remove saved selections and feedback through available local controls, remove imported resources separately, revoke site access and delete exported backups manually as needed. Browser/operating-system backup and synchronization behavior is outside the extension's control. Users may explicitly export learning/settings/diagnostic files and choose to share them; they are not sent automatically. External resource or documentation links open a third-party page in the browser when clicked; the destination has its own privacy practices. Imported third-party resource licenses remain applicable. No payment or account data is requested.

The extension's handling of user data is intended to comply with the Chrome Web Store User Data Policy, including Limited Use requirements. Verify this statement against the final release and applicable law before publication. No sale of user data or advertising use is part of this candidate.

## Contact
Publisher name, public support contact, public HTTPS policy URL, and effective date: unresolved publication gates. Do not publish this draft with unresolved fields.

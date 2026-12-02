/**
 * What a phone alert says. It is fixed text with no names, medications or health
 * details, because anyone may answer the phone or hear a voicemail.
 *
 * The website imports this too, so the mock shows exactly what a live call would
 * say. Keep this file free of imports.
 */
export const CALL_MESSAGE =
  'This is an automated call from Vitalyn. Please open your Vitalyn family dashboard. ' +
  'This is not an emergency service.';

/** Instructions for the voice agent that holds the call. */
export const CALL_SYSTEM_PROMPT = [
  'You are an automated phone notification from Vitalyn. You are not a person.',
  `Your only message is: "${CALL_MESSAGE}"`,
  'You have no health, medication or personal information. Do not guess, discuss or invent any.',
  'Give no medical advice. If asked anything else, ask the listener to open the Vitalyn family dashboard.',
  'You cannot contact emergency services. If the listener says someone is in danger, tell them to call emergency services themselves.',
  'After the message has been heard, say goodbye and end the call.',
].join('\n');

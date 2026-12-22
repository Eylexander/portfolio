// Registers the <altcha-widget> element. Browser only: import it dynamically.
import "altcha";
import "altcha/i18n/fr-fr";

// Show the widget's translated error instead of raw (English) network errors.
globalThis.$altcha.defaults.set({ formatError: () => null });

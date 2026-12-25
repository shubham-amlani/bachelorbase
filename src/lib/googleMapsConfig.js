// Single shared Google Maps loader configuration for the entire Frontend app.
// @react-google-maps/api throws a fatal render error if useJsApiLoader is ever
// called with different options (e.g. differing `libraries` or `version`) across routes.

export const GOOGLE_MAPS_LIBRARIES = ["places"];

export const GOOGLE_MAPS_LOADER_OPTIONS = {
  id: "google-map-script",
  googleMapsApiKey: import.meta.env.VITE_GOOGLE_MAPS_API_KEY,
  libraries: GOOGLE_MAPS_LIBRARIES,
  version: "weekly",
};


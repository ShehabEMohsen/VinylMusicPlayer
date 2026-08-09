
const CLIENT_ID = import.meta.env.VITE_CLIENT_ID;
const REDIRECT_URI = import.meta.env.VITE_REDIRECT_URI;

const SCOPES = [
  "user-read-email",
  "user-read-private",
  "playlist-read-private",
  "playlist-read-collaborative",
  "user-read-playback-state",
];

const generateCodeVerifier = (length: number): string => {
  const possible =
    "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~";

  const randomValues = crypto.getRandomValues(new Uint8Array(length));

  return Array.from(randomValues)
    .map((value) => possible[value % possible.length])
    .join("");
};

const generateCodeChallenge = async (
  codeVerifier: string
): Promise<string> => {
  const data = new TextEncoder().encode(codeVerifier);

  const digest = await crypto.subtle.digest("SHA-256", data);

  return btoa(String.fromCharCode(...new Uint8Array(digest)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
};

export const getSpotifyAuthUrl = async (): Promise<string> => {
  const codeVerifier = generateCodeVerifier(128);

  localStorage.setItem("spotify_code_verifier", codeVerifier);

  const codeChallenge = await generateCodeChallenge(codeVerifier);

  const params = new URLSearchParams({
    response_type: "code",
    client_id: CLIENT_ID,
    redirect_uri: REDIRECT_URI,
    scope: SCOPES.join(" "),
    code_challenge_method: "S256",
    code_challenge: codeChallenge,
  });

  return `https://accounts.spotify.com/authorize?${params.toString()}`;
};

export const getAccessTokenFromUrl = async (): Promise<string | null> => {
  const params = new URLSearchParams(window.location.search);

  const code = params.get("code");

  if (!code) {
    return null;
  }

  const codeVerifier = localStorage.getItem("spotify_code_verifier");

  if (!codeVerifier) {
    console.error("Spotify code verifier not found");
    return null;
  }

  try {
    const response = await fetch("https://accounts.spotify.com/api/token", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({
        client_id: CLIENT_ID,
        grant_type: "authorization_code",
        code,
        redirect_uri: REDIRECT_URI,
        code_verifier: codeVerifier,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      console.error("Spotify token error:", data);
      return null;
    }

    localStorage.removeItem("spotify_code_verifier");

    return data.access_token;
  } catch (error) {
    console.error("Failed to get Spotify access token:", error);
    return null;
  }
};

const CLIENT_ID = import.meta.env.VITE_CLIENT_ID;
const REDIRECT_URI = `${import.meta.env.VITE_REDIRECT_URI}`;
const SCOPES = [
    "user-read-email",
    "user-read-private",
    "playlist-read-private",
    "playlist-read-collaborative",
    "user-read-playback-state",
]

// Generate a random string for code verifier
const generateRandomString = (length: number): string => {
    const possible = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    const values = crypto.getRandomValues(new Uint8Array(length));
    return values.reduce((acc, x) => acc + possible[x % possible.length], "");
}

// Generate code challenge from verifier
const sha256 = async (plain: string): Promise<ArrayBuffer> => {
    const encoder = new TextEncoder();
    const data = encoder.encode(plain);
    return crypto.subtle.digest('SHA-256', data);
}

const base64encode = (input: ArrayBuffer): string => {
    return btoa(String.fromCharCode(...new Uint8Array(input)))
        .replace(/=/g, '')
        .replace(/\+/g, '-')
        .replace(/\//g, '_');
}

export const getSpotifyAuthUrl = async (): Promise<string> => {
    const codeVerifier = generateRandomString(64);
    const hashed = await sha256(codeVerifier);
    const codeChallenge = base64encode(hashed);
    
    // Store code verifier for later use
    window.localStorage.setItem('code_verifier', codeVerifier);
    
    const scope = encodeURIComponent(SCOPES.join(" "));
    const authUrl = new URL("https://accounts.spotify.com/authorize");
    
    const params = {
        response_type: 'code',
        client_id: CLIENT_ID,
        scope: SCOPES.join(" "),
        code_challenge_method: 'S256',
        code_challenge: codeChallenge,
        redirect_uri: REDIRECT_URI,
    };
    
    authUrl.search = new URLSearchParams(params).toString();
    return authUrl.toString();
};

export const getAccessTokenFromUrl = async (): Promise<string | null> => {
    const urlParams = new URLSearchParams(window.location.search);
    const code = urlParams.get('code');
    
    if (!code) {
        return null;
    }
    
    const codeVerifier = window.localStorage.getItem('code_verifier');
    
    if (!codeVerifier) {
        return null;
    }
    
    // Exchange code for access token
    const payload = {
        method: 'POST',
        headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
            client_id: CLIENT_ID,
            grant_type: 'authorization_code',
            code,
            redirect_uri: REDIRECT_URI,
            code_verifier: codeVerifier,
        }),
    };
    
    try {
        const response = await fetch('https://accounts.spotify.com/api/token', payload);
        const data = await response.json();
        
        // Clean up
        window.localStorage.removeItem('code_verifier');
        
        if (data.access_token) {
            // Store the access token
            window.localStorage.setItem('spotify_access_token', data.access_token);
            
            // Store refresh token if provided
            if (data.refresh_token) {
                window.localStorage.setItem('spotify_refresh_token', data.refresh_token);
            }
            
            // Clean up URL
            window.history.replaceState({}, document.title, window.location.pathname);
            
            return data.access_token;
        }
        
        return null;
    } catch (error) {
        console.error('Error getting access token:', error);
        return null;
    }
}
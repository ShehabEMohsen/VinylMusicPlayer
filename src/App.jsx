import { useEffect, useState } from 'react'
import './App.css'
import Vinyl from './components/Vinyl'
import Login from './components/Login'
import { getAccessTokenFromUrl } from './utils/auth';

function App() {
  const [token, setToken] = useState(null);
  const [userInfo, setUserInfo] = useState(null);
  const [playlists, setPlaylists] = useState([]);

useEffect(() => {
  const handleSpotifyCallback = async () => {
    // Check if Spotify redirected back with an authorization code
    const accessToken = await getAccessTokenFromUrl();

    if (accessToken) {
      setToken(accessToken);

      // Remove ?code=... from the URL
      window.history.replaceState({}, "", "/");

      return;
    }

    // If we already have a token, fetch the user's Spotify data
    if (token) {
      fetch("https://api.spotify.com/v1/me", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })
        .then((response) => {
          if (!response.ok) {
            throw new Error("Failed to fetch information");
          }

          return response.json();
        })
        .then((data) => {
          setUserInfo(data);

          fetch(`https://api.spotify.com/v1/users/${data.id}/playlists`, {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          })
            .then((response) => {
              if (!response.ok) {
                throw new Error("Failed to fetch playlists");
              }

              return response.json();
            })
            .then((playlistsData) => {
              setPlaylists(playlistsData.items || []);
            })
            .catch((error) => {
              console.error("Error fetching playlists:", error);
            });
        })
        .catch((error) => {
          console.error("Error fetching user information:", error);
        });
    }
  };

  handleSpotifyCallback();
}, [token]);


  return (
    <>
      {/* <Vinyl/> */}
      {token ? (
  <div>
    <Vinyl user={userInfo} token={token} />
    {/* <Playlists playlists={playlists} /> */}
  </div>
) : (
  <Login />
)}
    </>
  )
}

export default App

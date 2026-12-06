import { useState, useEffect } from "react";
import axios from "axios";

const Profile = () => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const response = await axios.get("http://localhost:3000/profile", {
          withCredentials: true,
        });
        console.log(response.data);
        setUser(response.data);
      } catch (error) {
        setUser(null);
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, []);
  if (loading) {
    return (
      <div style={{ padding: 16 }}>
        <div
          style={{
            width: 80,
            height: 80,
            borderRadius: "50%",
            backgroundColor: "#e0e0e0",
            marginBottom: 12,
          }}
        />
        <div
          style={{
            width: 180,
            height: 24,
            borderRadius: 4,
            backgroundColor: "#e0e0e0",
            marginBottom: 8,
          }}
        />
        <div
          style={{
            width: 220,
            height: 16,
            borderRadius: 4,
            backgroundColor: "#e0e0e0",
          }}
        />
      </div>
    );
  }
  if (!user) return <p>Not logged in.</p>;
  return (
    <div>
      <div style={{ marginTop: 16 }}>
        <a
          href="http://localhost:3000/logout"
          style={{
            display: "inline-block",
            padding: "8px 16px",
            backgroundColor: "#e53e3e",
            color: "#fff",
            textDecoration: "none",
            borderRadius: "4px",
          }}
        >
          Log out
        </a>
      </div>
      <h2>Hello {user.given_name || user.name}</h2>
      <p>{user.email}</p>
      {user.picture && (
        <img
          src={user.picture}
          alt={user.name}
          style={{ width: 80, borderRadius: "50%" }}
        />

      )}
    </div>
  );
};

export default Profile;

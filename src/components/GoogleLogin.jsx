
import { useState } from "react";
import { supabase } from "../supabase";

export default function GoogleLogin() {
  const [loading, setLoading] = useState(false);

  const handleGoogleLogin = async () => {
    if (loading) return;

    setLoading(true);

    try {
      const redirectUrl = window.location.origin;

      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: redirectUrl,
          queryParams: {
            access_type: "offline",
            prompt: "select_account",
          },
        },
      });

      if (error) {
        throw error;
      }

      console.log("OAuth redirect started:", data);
    } catch (error) {
      console.error("Google Login Error:", error);
      alert(error.message || "Google login failed.");
      setLoading(false);
    }
  };

  return (
    <button
      type="button"
      className="google-login-btn"
      onClick={handleGoogleLogin}
      disabled={loading}
    >
      <img
        src="https://www.svgrepo.com/show/475656/google-color.svg"
        alt="Google"
      />

      {loading ? "Redirecting..." : "Continue with Google"}
    </button>
  );
}

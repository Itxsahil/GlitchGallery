// src/auth.js
import { account, OAuthProvider } from "../lib/appwrite";

export const loginWithGoogle = async () => {
  try {
    // Correct API: provider as string, success URL, failure URL
    // IMPORTANT: Must provide redirect URLs for web apps
    await account.createOAuth2Session(
      OAuthProvider.Google,
      `${window.location.origin}/dashboard`,
      `${window.location.origin}/login?error=oauth_failed`
    );
  } catch (error) {
    console.error("Login error:", error);
    throw error;
  }
};

export const logoutUser = async () => {
  try {
    await account.deleteSession("current");
    // Redirect to login page after logout
    window.location.href = "/login";
  } catch (error) {
    console.error("Logout error:", error);
    throw error;
  }
};

export const getUser = async () => {
  try {
    return await account.get();
  } catch {
    // User not authenticated - this is expected, don't log as error
    return null;
  }
};

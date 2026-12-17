import * as AuthSession from "expo-auth-session";
import * as SecureStore from "expo-secure-store";

import { fetchAPI } from "@/lib/fetch";

export const tokenCache = {
  async getToken(key: string) {
    try {
      const item = await SecureStore.getItemAsync(key);
      if (item) {
        console.log(`${key} was used 🔐 \n`);
      } else {
        console.log("No values stored under key: " + key);
      }
      return item;
    } catch (error) {
      console.error("SecureStore get item error: ", error);
      await SecureStore.deleteItemAsync(key);
      return null;
    }
  },
  async saveToken(key: string, value: string) {
    try {
      return SecureStore.setItemAsync(key, value);
    } catch (err) {
      return;
    }
  },
};

export const googleOAuth = async (startSSOFlow: any) => {
  try {
    const { createdSessionId, setActive, signUp, signIn, authSessionResult } = await startSSOFlow({
      strategy: "oauth_google",
      // exp://<your-ip>:8081/--/ in Expo Go, ss:// in a real build
      redirectUrl: AuthSession.makeRedirectUri(),
    });

    if (createdSessionId) {
      if (setActive) {
        await setActive({ session: createdSessionId });

        // Handle new user creation
        if (signUp?.createdUserId) {
          try {
            await fetchAPI("/(api)/user", {
              method: "POST",
              body: JSON.stringify({
                name: `${signUp.firstName} ${signUp.lastName}`,
                email: signUp.emailAddress,
                clerkId: signUp.createdUserId,
              }),
            });
          } catch (apiError) {
            console.log("User creation API not available:", apiError);
            // Continue even if API fails
          }
        }

        return {
          success: true,
          code: "success",
          message: `Welcome ${signUp?.firstName || signIn?.firstName || ''}! You have successfully signed in with Google`,
        };
      }
    }

    // No session: say why, instead of a generic message.
    if (authSessionResult && authSessionResult.type !== "success") {
      return { success: false, message: `Google sign-in was not completed (${authSessionResult.type}).` };
    }
    const missing = signUp?.missingFields?.length ? signUp.missingFields.join(", ") : "";
    console.log("Google OAuth: no session", { signUpStatus: signUp?.status, missing, signInStatus: signIn?.status });
    return {
      success: false,
      message: missing
        ? `Your Clerk settings require more sign-up fields than Google provides: ${missing}. Make them optional in the Clerk dashboard (User & authentication).`
        : `Google sign-in did not create a session (sign-up: ${signUp?.status ?? "none"}, sign-in: ${signIn?.status ?? "none"}).`,
    };
  } catch (err: any) {
    console.error("Google OAuth error:", err);
    
    // Handle session exists case
    if (err.code === "session_exists") {
      return {
        success: true,
        code: "session_exists",
        message: "Welcome back! Redirecting to home screen.",
      };
    }

    return {
      success: false,
      code: err.code,
      message: err?.errors?.[0]?.longMessage || err?.message || "An error occurred while signing in with Google",
    };
  }
};
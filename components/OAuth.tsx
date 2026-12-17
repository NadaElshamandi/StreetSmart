import { useSSO } from "@clerk/clerk-expo";
import * as WebBrowser from "expo-web-browser";
import { useEffect } from "react";
import { Platform } from "react-native";
import { router } from "expo-router";
import { Alert, Image, Text, View } from "react-native";

import CustomButton from "@/components/CustomButton";
import { icons } from "@/constants";
import { googleOAuth } from "@/lib/auth";

// Lets the auth browser hand the result back to the app (needed on Android and in Expo Go).
WebBrowser.maybeCompleteAuthSession();

// Pre-loads the browser on Android so the Google page opens faster.
const useWarmUpBrowser = () => {
  useEffect(() => {
    if (Platform.OS !== "android") return;
    void WebBrowser.warmUpAsync();
    return () => {
      void WebBrowser.coolDownAsync();
    };
  }, []);
};

const OAuth = () => {
  useWarmUpBrowser();
  const { startSSOFlow } = useSSO();

  const handleGoogleSignIn = async () => {
    const result = await googleOAuth(startSSOFlow);

    if (result.success) {
      // Navigate immediately on success without showing alert
      router.replace("/(root)/tabs/home");
    } else {
      // Only show alert for errors
      Alert.alert("Error", result.message);
    }
  };

  return (
    <View>
      <CustomButton
        title="Log In with Google"
        className="mt-5 w-full shadow-none"
        IconLeft={() => (
          <Image
            source={icons.google}
            resizeMode="contain"
            className="w-5 h-5 mx-2"
          />
        )}
        bgVariant="outline"
        textVariant="primary"
        onPress={handleGoogleSignIn}
      />
    </View>
  );
};

export default OAuth;
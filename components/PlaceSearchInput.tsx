// Search box with place suggestions from /(api)/autocomplete (Geoapify).
// Drop-in replacement for the old Google-based input: same props, same handlePress callback.
// The suggestion list is part of the normal layout (not absolutely positioned) because Android
// does not deliver taps to children drawn outside their parent's bounds.

import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Image, Keyboard, Text, TextInput, TouchableOpacity, View } from "react-native";

import { Ionicons } from "@expo/vector-icons";

import { icons } from "@/constants";
import { fonts, radius, useTheme } from "@/constants/theme";
import { fetchAPI } from "@/lib/fetch";
import { useLocationStore } from "@/store";
import { GoogleInputProps } from "@/types/type";
import type { Suggestion } from "@/lib/autocomplete";

const DEBOUNCE_MS = 300;
const MIN_LENGTH = 2;

const PlaceSearchInput = ({ icon, initialLocation, textInputBackgroundColor, handlePress }: GoogleInputProps) => {
  const { colors, type, shadow } = useTheme();
  const { userLatitude, userLongitude } = useLocationStore();
  const [text, setText] = useState("");
  const [results, setResults] = useState<Suggestion[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const requestId = useRef(0); // ignore answers to older keystrokes

  useEffect(() => {
    const q = text.trim();
    if (q.length < MIN_LENGTH) {
      setResults([]);
      setError(null);
      return;
    }
    const id = ++requestId.current;
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const near = userLatitude && userLongitude ? `&lat=${userLatitude}&lng=${userLongitude}` : "";
        const res = await fetchAPI(`/(api)/autocomplete?text=${encodeURIComponent(q)}${near}`);
        if (id !== requestId.current) return;
        setResults(res.data ?? []);
        setError(null);
      } catch (e) {
        if (id !== requestId.current) return;
        setResults([]);
        setError((e as Error).message);
      } finally {
        if (id === requestId.current) setLoading(false);
      }
    }, DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [text, userLatitude, userLongitude]);

  const select = (s: Suggestion) => {
    setText(s.title);
    setOpen(false);
    setResults([]);
    Keyboard.dismiss();
    handlePress({ latitude: s.latitude, longitude: s.longitude, address: s.address });
  };

  const showList = open && text.trim().length >= MIN_LENGTH && (results.length > 0 || !!error || (!loading && results.length === 0));

  return (
    <View>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          height: 52,
          borderWidth: 1,
          borderColor: open ? colors.primary : colors.border,
          borderRadius: radius.lg,
          backgroundColor: textInputBackgroundColor || colors.surface,
          paddingHorizontal: 14,
        }}
      >
        <Image source={icon ? icon : icons.search} style={{ width: 20, height: 20, tintColor: colors.muted }} resizeMode="contain" />
        <TextInput
          value={text}
          onChangeText={(t) => {
            setText(t);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          placeholder={initialLocation ?? "Where do you want to go?"}
          placeholderTextColor={colors.subtle}
          autoCorrect={false}
          autoCapitalize="none"
          returnKeyType="search"
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          style={{ flex: 1, height: "100%", marginLeft: 10, fontSize: 15, fontFamily: fonts.medium, color: colors.ink }}
        />
        {loading ? (
          <ActivityIndicator size="small" color={colors.primary} />
        ) : text.length > 0 ? (
          <TouchableOpacity onPress={() => { setText(""); setResults([]); }} hitSlop={10} accessibilityLabel="Clear search">
            <Ionicons name="close-circle" size={18} color={colors.subtle} />
          </TouchableOpacity>
        ) : null}
      </View>

      {showList && (
        <View
          style={{
            marginTop: 5,
            backgroundColor: colors.surface,
            borderRadius: radius.lg,
            borderWidth: 1,
            borderColor: colors.border,
            maxHeight: 240,
            overflow: "hidden",
            shadowColor: "#000",
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.25,
            shadowRadius: 3.84,
            elevation: 5,
          }}
        >
          {error ? (
            <Text style={{ padding: 13, color: colors.danger, fontFamily: fonts.medium }}>{error}</Text>
          ) : results.length === 0 ? (
            <Text style={{ padding: 13, color: colors.muted, fontFamily: fonts.medium }}>No places found</Text>
          ) : (
            results.map((s, i) => (
              <TouchableOpacity
                key={s.id}
                onPress={() => select(s)}
                style={{ flexDirection: "row", alignItems: "center", padding: 12, borderTopWidth: i ? 1 : 0, borderTopColor: colors.border }}
              >
                <Ionicons name="location-outline" size={18} color={colors.primary} />
                <View style={{ flex: 1, marginLeft: 10 }}>
                  <Text numberOfLines={1} style={{ fontSize: 15, color: colors.ink, fontFamily: fonts.semibold }}>
                    {s.title}
                  </Text>
                  {!!s.subtitle && (
                    <Text numberOfLines={1} style={{ fontSize: 13, color: colors.muted, fontFamily: fonts.regular, marginTop: 2 }}>
                      {s.subtitle}
                    </Text>
                  )}
                </View>
              </TouchableOpacity>
            ))
          )}
        </View>
      )}
    </View>
  );
};

export default PlaceSearchInput;

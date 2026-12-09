import { useState, type FC } from "react";
import { Pressable, Share, Text, View } from "react-native";
import { serializeDataExport, type MemorizeStore } from "@emindray/client";

import { i18n } from "../locales/i18n";

type Props = {
  store: MemorizeStore;
};

/**
 * Data export block (#149 T4), rendered in Settings for every user
 * — signed in or not, because the data is local first. Native has
 * no file-download affordance in the codebase, so the export goes
 * through React Native's built-in Share sheet (no new dependency).
 * The payload comes from @emindray/client's builder, which picks
 * fields explicitly so no secret can ever be included. Plain RN
 * primitives, no styling (all styling lives in @spudly/ui).
 */
const ExportSection: FC<Props> = ({ store }) => {
  const [error, setError] = useState<string | null>(null);
  const handleExport = (): void => {
    Share.share({
      title: i18n._({ id: "export.title", message: "Your data" }),
      message: serializeDataExport(store.getState().data),
    }).then(
      () => {
        setError(null);
      },
      () => {
        setError(i18n._({ id: "export.failed", message: "Couldn't export your data. Try again." }));
      },
    );
  };
  return (
    <View>
      <Text>{i18n._({ id: "export.title", message: "Your data" })}</Text>
      <Text>
        {i18n._({
          id: "export.description",
          message: "Save a copy of your verses and settings as JSON.",
        })}
      </Text>
      {error ? <Text>{error}</Text> : null}
      <Pressable
        accessibilityLabel={i18n._({ id: "export.action", message: "Export my data" })}
        accessibilityRole="button"
        onPress={handleExport}
      >
        <Text>{i18n._({ id: "export.action", message: "Export my data" })}</Text>
      </Pressable>
    </View>
  );
};

export default ExportSection;

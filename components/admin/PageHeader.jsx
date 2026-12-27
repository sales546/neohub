import { Children, Fragment } from "react";
import { Magnet, View, ViewHead } from "@/components/ui/dashboard-blocks";

export default function PageHeader({ title, description, actions }) {
  const buttons = Children.toArray(actions?.type === Fragment ? actions.props.children : actions);
  return (
    <View className="[&>div]:mb-0!">
      <ViewHead title={title} sub={description}>
        {buttons.length ? buttons.map((button) => <Magnet key={button.key}>{button}</Magnet>) : null}
      </ViewHead>
    </View>
  );
}

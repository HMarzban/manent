// The role a share gives, chosen from a list that starts with none chosen: the role is never defaulted.
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  useWords,
} from "@manent/ui";
import { useMemo } from "react";
import type { ReactNode } from "react";
import { SHARE_ROLES } from "./share-requests.ts";
import type { ShareRole } from "./share-requests.ts";

/** Named by `labelledBy`, the id of the words it is for, or else by its placeholder. */
export function RoleSelect(props: {
  value: ShareRole | null;
  onChange(role: ShareRole): void;
  labelledBy?: string;
  className?: string;
}): ReactNode {
  const { onChange } = props;
  const words = useWords("sharing");
  const items = useMemo(
    () =>
      SHARE_ROLES.map((role) => ({
        value: role,
        label: words.roles[role],
      })),
    [words],
  );
  return (
    <Select
      items={items}
      value={props.value}
      onValueChange={(chosen) => {
        const role = SHARE_ROLES.find((r) => r === chosen);
        if (role !== undefined) onChange(role);
      }}
    >
      <SelectTrigger
        aria-labelledby={props.labelledBy}
        aria-label={
          props.labelledBy === undefined ? words.chooseRole : undefined
        }
        className={props.className}
      >
        <SelectValue placeholder={words.chooseRole} />
      </SelectTrigger>
      <SelectContent>
        {items.map((item) => (
          <SelectItem key={item.value} value={item.value}>
            {item.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

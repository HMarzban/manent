// Lightweight probe that resolves whether the signed-in user can update project-level element styles.
import { DOC_ROLES, indexDocId } from "@manent/sync-protocol";
import { useEffect } from "react";
import { readPerson } from "../../session.ts";
import { useEnvironment, useServices } from "../../services/context.tsx";

export function ProjectStyleProbe(props: {
  docId: string;
  projectId: string;
  onOwner: (owner: boolean) => void;
}): null {
  const { docId, projectId, onOwner } = props;
  const { userId } = useServices();
  const { tabStorage } = useEnvironment();
  useEffect(() => {
    let active = true;
    const person = readPerson(tabStorage);
    const token = person?.userId === userId ? person.token : null;
    const describe = (id: string): Promise<unknown> =>
      fetch("/api/docs/describe", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token === null ? {} : { Authorization: `Bearer ${token}` }),
        },
        body: JSON.stringify({ docId: id }),
      }).then((res) => (res.status === 200 ? res.json() : null));
    void describe(indexDocId("project", projectId))
      .then((body) => (body === null ? describe(docId) : body))
      .then((body: unknown) => {
        if (!active || typeof body !== "object" || body === null) return;
        const role = Reflect.get(body, "role");
        const caps = Reflect.get(body, "capabilities");
        if (!DOC_ROLES.some((known) => known === role) || !Array.isArray(caps))
          return;
        onOwner(role === "owner" || caps.includes("issue_revisions"));
      })
      .catch(() => {
        // leave default until answered; the server refuses a write the role may not make
      });
    return () => {
      active = false;
    };
  }, [docId, projectId, tabStorage, userId, onOwner]);
  return null;
}

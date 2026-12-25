"use client";

import { useEffect, useRef } from "react";
import { EditorState } from "@codemirror/state";
import { EditorView } from "@codemirror/view";
import { basicSetup } from "codemirror";
import { python } from "@codemirror/lang-python";
import { oneDark } from "@codemirror/theme-one-dark";

interface CodeEditorProps {
  value: string;
  onChange: (value: string) => void;
  onRunShortcut?: () => void;
}

const studioDarkTheme = EditorView.theme({
  "&": {
    backgroundColor: "#0F172A",
    color: "#E2E8F0",
    height: "100%",
  },
  ".cm-gutters": {
    backgroundColor: "#0F172A",
    color: "#64748B",
    borderRight: "1px solid #1E293B",
  },
  ".cm-activeLine": {
    backgroundColor: "#1E293B80",
  },
  ".cm-activeLineGutter": {
    backgroundColor: "#1E293B",
    color: "#CBD5E1",
  },
  ".cm-content": {
    paddingTop: "12px",
    paddingBottom: "12px",
  },
});

export function CodeEditor({
  value,
  onChange,
  onRunShortcut,
}: CodeEditorProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const viewRef = useRef<EditorView | null>(null);
  const onChangeRef = useRef(onChange);
  const onRunShortcutRef = useRef(onRunShortcut);

  onChangeRef.current = onChange;
  onRunShortcutRef.current = onRunShortcut;

  useEffect(() => {
    if (!hostRef.current) return;

    const state = EditorState.create({
      doc: value,
      extensions: [
        basicSetup,
        python(),
        oneDark,
        studioDarkTheme,
        EditorView.lineWrapping,
        EditorView.updateListener.of((update) => {
          if (update.docChanged) {
            onChangeRef.current(update.state.doc.toString());
          }
        }),
        EditorView.domEventHandlers({
          keydown: (event) => {
            if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
              event.preventDefault();
              onRunShortcutRef.current?.();
              return true;
            }
            return false;
          },
        }),
      ],
    });

    const view = new EditorView({
      state,
      parent: hostRef.current,
    });
    viewRef.current = view;

    return () => {
      view.destroy();
      viewRef.current = null;
    };
    // Only mount once; external updates are synced below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync external updates (e.g. reset code or apply hint template)
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    const current = view.state.doc.toString();
    if (current !== value) {
      view.dispatch({
        changes: { from: 0, to: current.length, insert: value },
      });
    }
  }, [value]);

  return (
    <div
      ref={hostRef}
      data-testid="code-editor"
      className="h-full w-full overflow-hidden bg-slate-900"
    />
  );
}

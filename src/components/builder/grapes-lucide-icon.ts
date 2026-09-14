import { ALL_LUCIDE_ICONS, getLucideSvg } from "@/lib/lucide-icon-registry";

export const LUCIDE_ICON_TYPE = "lucide-icon";
export const LUCIDE_ICON_CMD = "lucide-icon:open-picker";

interface SetupLucideIconOptions {
  onOpenPicker: (component: any) => void;
}

export function setupLucideIconPlugin(
  editor: any,
  options: SetupLucideIconOptions
) {
  // 1. Register Command to open Icon Picker Dialog
  editor.Commands.add(LUCIDE_ICON_CMD, {
    run(currentEditor: any, sender: any, opts: { target?: any } = {}) {
      const target = opts.target || currentEditor.getSelected();
      if (target) {
        options.onOpenPicker(target);
      }
    },
  });

  // 2. Register Component Type (mimicking nexomarket)
  editor.Components.addType(LUCIDE_ICON_TYPE, {
    isComponent: (el: HTMLElement) =>
      Boolean(
        el.getAttribute?.("data-lucide") ||
        el.getAttribute?.("data-component-type") === "lucide-icon" ||
        el.getAttribute?.("data-storefront-type") === "icon"
      ),
    model: {
      defaults: {
        name: "Lucide Icon",
        tagName: "span",
        droppable: false,
        editable: false,
        attributes: {
          "data-component-type": "lucide-icon",
          "data-lucide": "sparkles",
          "data-icon-size": "24",
          "data-icon-color": "var(--c-primary, #059669)",
        },
        traits: [
          {
            type: "select",
            name: "data-lucide",
            label: "Pilih Icon",
            options: ALL_LUCIDE_ICONS.map((icon) => ({
              id: icon.name,
              name: icon.name,
            })),
          },
          {
            type: "select",
            name: "data-icon-size",
            label: "Ukuran",
            options: [
              { id: "16", name: "16px (Kecil)" },
              { id: "20", name: "20px (Standar)" },
              { id: "24", name: "24px (Medium)" },
              { id: "32", name: "32px (Besar)" },
              { id: "48", name: "48px (Ekstra Besar)" },
              { id: "64", name: "64px (Jumbo)" },
            ],
          },
          {
            type: "select",
            name: "data-icon-color",
            label: "Warna",
            options: [
              {
                id: "var(--c-primary, #059669)",
                name: "Warna Tema (Primary)",
              },
              {
                id: "currentColor",
                name: "Warna Teks (Current)",
              },
              {
                id: "var(--c-muted-fg, #64748b)",
                name: "Muted Text",
              },
              {
                id: "#10b981",
                name: "Emerald (Hijau)",
              },
              {
                id: "#f59e0b",
                name: "Amber (Emas)",
              },
              {
                id: "#8b5cf6",
                name: "Purple (Lavender)",
              },
              {
                id: "#ef4444",
                name: "Rose (Merah)",
              },
            ],
          },
        ],
        style: {
          display: "inline-flex",
          "align-items": "center",
          "justify-content": "center",
          width: "24px",
          height: "24px",
        },
      },

      init(this: any) {
        this.listenTo(
          this,
          "change:attributes:data-lucide change:attributes:data-icon-size change:attributes:data-icon-color",
          this.handleIconChange
        );
        if (!this.components().length) {
          this.handleIconChange();
        }
      },

      handleIconChange(this: any) {
        const attrs = this.getAttributes();
        const iconName = attrs["data-lucide"] || "sparkles";
        const size = parseInt(attrs["data-icon-size"] || "24", 10);
        const color = attrs["data-icon-color"] || "var(--c-primary, #059669)";
        this.components(getLucideSvg(iconName, { size, color }));
        this.addStyle({
          width: `${size}px`,
          height: `${size}px`,
          display: "inline-flex",
          "align-items": "center",
          "justify-content": "center",
        });
      },
    },
  });

  // 3. Custom toolbar item & double click listener
  editor.on("component:selected", (component: any) => {
    if (!component) return;
    if (component.get("type") === "svg" || component.get("tagName")?.toLowerCase() === "svg") {
      const parent = component.parent();
      if (
        parent &&
        (parent.get("type") === LUCIDE_ICON_TYPE ||
          parent.getAttributes?.()["data-lucide"])
      ) {
        editor.select(parent);
        return;
      }
    }

    if (component.get("type") === LUCIDE_ICON_TYPE) {
      const toolbar = component.get("toolbar") || [];
      const exists = toolbar.some((item: any) => item.command === LUCIDE_ICON_CMD);
      if (!exists) {
        component.set("toolbar", [
          {
            attributes: { title: "Buka Katalog Icon" },
            command: LUCIDE_ICON_CMD,
            label: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="margin:auto;"><path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/></svg>`,
          },
          ...toolbar,
        ]);
      }
    }
  });

  editor.on("component:dblclick", (component: any) => {
    if (!component) return;
    if (component.get("type") === LUCIDE_ICON_TYPE) {
      editor.runCommand(LUCIDE_ICON_CMD, { target: component });
    } else if (
      component.get("type") === "svg" ||
      component.get("tagName")?.toLowerCase() === "svg"
    ) {
      const parent = component.parent();
      if (
        parent &&
        (parent.get("type") === LUCIDE_ICON_TYPE ||
          parent.getAttributes?.()["data-lucide"])
      ) {
        editor.runCommand(LUCIDE_ICON_CMD, { target: parent });
      }
    }
  });
}

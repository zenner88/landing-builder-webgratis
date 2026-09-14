export const SPACER_TYPE = "spacer";
export const DIVIDER_TYPE = "divider";

export function setupSpacerDividerPlugin(editor: any) {
  // 1. Spacer Component
  editor.Components.addType(SPACER_TYPE, {
    isComponent: (el: HTMLElement) =>
      Boolean(el.getAttribute?.("data-component-type") === "spacer"),
    model: {
      defaults: {
        name: "Spacer",
        tagName: "div",
        droppable: false,
        editable: false,
        attributes: {
          "data-component-type": "spacer",
          "data-spacer-size": "m",
        },
        traits: [
          {
            type: "select",
            name: "data-spacer-size",
            label: "Tinggi Jarak (Size)",
            options: [
              { id: "xs", name: "Ekstra Kecil (8px)" },
              { id: "s", name: "Kecil (16px)" },
              { id: "m", name: "Sedang (32px)" },
              { id: "l", name: "Besar (64px)" },
              { id: "xl", name: "Ekstra Besar (128px)" },
            ],
          },
        ],
        style: {
          height: "32px",
          "min-height": "8px",
          width: "100%",
        },
      },

      init(this: any) {
        this.listenTo(
          this,
          "change:attributes:data-spacer-size",
          this.handleSpacerSizeChange
        );
      },

      handleSpacerSizeChange(this: any) {
        const sizeMap: Record<string, string> = {
          xs: "8px",
          s: "16px",
          m: "32px",
          l: "64px",
          xl: "128px",
        };
        const size = this.getAttributes()["data-spacer-size"] || "m";
        const height = sizeMap[size] || "32px";
        this.addStyle({ height });
      },
    },
  });

  // 2. Divider Component
  editor.Components.addType(DIVIDER_TYPE, {
    isComponent: (el: HTMLElement) =>
      Boolean(el.getAttribute?.("data-component-type") === "divider"),
    model: {
      defaults: {
        name: "Divider",
        tagName: "div",
        droppable: false,
        editable: false,
        attributes: {
          "data-component-type": "divider",
          "data-divider-style": "solid",
          "data-divider-color": "#e2e8f0",
        },
        traits: [
          {
            type: "select",
            name: "data-divider-style",
            label: "Model Garis",
            options: [
              { id: "solid", name: "Solid (Lurus)" },
              { id: "dashed", name: "Dashed (Putus-putus)" },
              { id: "dotted", name: "Dotted (Titik-titik)" },
            ],
          },
          {
            type: "select",
            name: "data-divider-color",
            label: "Warna Garis",
            options: [
              { id: "#e2e8f0", name: "Abu-abu Terang (#e2e8f0)" },
              { id: "#cbd5e1", name: "Abu-abu Medium (#cbd5e1)" },
              { id: "#0f172a", name: "Hitam Pekat (#0f172a)" },
              { id: "var(--primary, #2563eb)", name: "Tema Primary" },
            ],
          },
        ],
        style: {
          width: "100%",
          padding: "16px 0",
        },
      },

      init(this: any) {
        this.listenTo(
          this,
          "change:attributes:data-divider-style change:attributes:data-divider-color",
          this.handleDividerChange
        );
        if (!this.components().length) {
          this.handleDividerChange();
        }
      },

      handleDividerChange(this: any) {
        const attrs = this.getAttributes();
        const lineStyle = attrs["data-divider-style"] || "solid";
        const color = attrs["data-divider-color"] || "#e2e8f0";

        this.components(`
          <div style="padding: 16px 0; width: 100%;">
            <hr style="margin: 0; border: 0; border-top: 1px ${lineStyle} ${color}; width: 100%;" />
          </div>
        `);
      },
    },
  });
}

export const CUSTOM_CODE_TYPE = "custom-code";
export const CUSTOM_CODE_CMD = "custom-code:open-modal";

interface SetupCustomCodeOptions {
  onOpenModal: (component: any) => void;
}

export function setupCustomCodePlugin(editor: any, options: SetupCustomCodeOptions) {
  // 1. Register Trait Type
  editor.TraitManager.addType("custom-code-textarea", {
    createInput({ trait }: any) {
      const el = document.createElement("div");
      el.className = "gjs-custom-code-trait-wrapper";
      el.innerHTML = `
        <textarea 
          class="gjs-custom-code-textarea"
          rows="5"
          placeholder="<!-- Masukkan kode HTML atau embed di sini... -->"
        ></textarea>
        <button type="button" class="gjs-custom-code-trait-btn">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>
          <span>Buka Editor Penuh</span>
        </button>
      `;

      const textarea = el.querySelector("textarea") as HTMLTextAreaElement;
      const button = el.querySelector("button") as HTMLButtonElement;

      textarea.addEventListener("input", () => {
        const comp = trait.target;
        if (comp) {
          comp.set("content", textarea.value);
        }
      });

      button.addEventListener("click", () => {
        const comp = trait.target;
        editor.runCommand(CUSTOM_CODE_CMD, { target: comp });
      });

      return el;
    },
    onUpdate({ elInput, component }: any) {
      const textarea = elInput.querySelector("textarea");
      if (textarea && component) {
        textarea.value = component.get("content") || "";
      }
    },
  });

  // 2. Register Command
  editor.Commands.add(CUSTOM_CODE_CMD, {
    run(currentEditor: any, sender: any, opts: { target?: any } = {}) {
      const target = opts.target || currentEditor.getSelected();
      if (target) {
        options.onOpenModal(target);
      }
    },
  });

  // 3. Register Component Type
  editor.Components.addType(CUSTOM_CODE_TYPE, {
    model: {
      defaults: {
        name: "HTML",
        editable: false,
        droppable: false,
        resizable: false,
        badgable: true,
        highlightable: true,
        content: "",
        traits: [
          {
            type: "custom-code-textarea",
            name: "content",
            label: "Kode HTML / Embed",
          },
        ],
      },

      init(this: any) {
        this.listenTo(this, "change:content", this.onContentChange);
      },

      onContentChange(this: any) {
        const view = this.getView?.();
        if (view) {
          view.render();
        }
      },

      // Crucial: Only export the raw user content to the live site HTML
      toHTML(this: any) {
        return this.get("content") || "";
      },
    },

    view: {
      tagName: "div",
      events: {
        dblclick: "onDblClick",
      },

      init(this: any) {
        this.listenTo(this.model, "change:content", this.onRender);
      },

      onDblClick(this: any, e: MouseEvent) {
        e.stopPropagation();
        editor.runCommand(CUSTOM_CODE_CMD, { target: this.model });
      },

      onRender(this: any) {
        const el = this.el;
        const content = (this.model?.get("content") || "").trim();

        if (!content) {
          el.innerHTML = `
            <div class="gjs-custom-code-placeholder" style="display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; padding: 28px 16px; border: 1.5px dashed currentColor; border-radius: 8px; opacity: 0.8; text-align: center; user-select: none; cursor: pointer;">
              <div style="display: inline-flex; align-items: center; gap: 8px; padding: 6px 14px; border-radius: 6px; background: rgba(16, 185, 129, 0.12); color: #10b981; font-size: 13px; font-weight: 600;">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>
                <span>HTML / Embed</span>
              </div>
              <div style="font-size: 12px; opacity: 0.7;">Klik dua kali atau buka tab Traits untuk memasukkan kode</div>
            </div>
          `;
          return;
        }

        el.innerHTML = content;

        // If content is non-visual (e.g. only <script> or 0 height), prepend an indicator so it remains clickable
        requestAnimationFrame(() => {
          if (el.offsetHeight < 10) {
            const hasVisual = el.querySelector("iframe, img, video, svg, canvas, input, button, table, form");
            if (!hasVisual) {
              const indicator = document.createElement("div");
              indicator.className = "gjs-custom-code-script-pill";
              indicator.setAttribute("style", "display: inline-flex; align-items: center; gap: 6px; padding: 4px 10px; font-size: 11px; font-family: monospace; border: 1px dashed currentColor; border-radius: 4px; opacity: 0.7; margin: 4px; user-select: none;");
              indicator.innerHTML = `
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>
                <span>Script / Embed (${content.length} karakter)</span>
              `;
              el.prepend(indicator);
            }
          }
        });

        // Safely execute scripts inside the canvas iframe
        try {
          const scripts = el.querySelectorAll("script");
          scripts.forEach((oldScript: HTMLScriptElement) => {
            const newScript = document.createElement("script");
            Array.from(oldScript.attributes).forEach((attr) => {
              newScript.setAttribute(attr.name, attr.value);
            });
            newScript.textContent = oldScript.textContent;
            oldScript.parentNode?.replaceChild(newScript, oldScript);
          });
        } catch (err) {
          console.warn("Script execution warning in canvas:", err);
        }
      },
    },
  });

  // 4. Custom toolbar item
  editor.on("component:selected", (component: any) => {
    if (component?.get?.("type") === CUSTOM_CODE_TYPE) {
      const toolbar = component.get("toolbar") || [];
      const exists = toolbar.some((item: any) => item.command === CUSTOM_CODE_CMD);
      if (!exists) {
        component.set("toolbar", [
          {
            attributes: { title: "Edit Kode HTML" },
            command: CUSTOM_CODE_CMD,
            label: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="margin:auto;"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>`,
          },
          ...toolbar,
        ]);
      }
    }
  });
}

export function createColorFieldEnhancer(
  editor: any,
  markDirty: () => void
) {
  const rgbToHex = (val: string) => {
    if (!val || val === "transparent" || val.includes("rgba(0, 0, 0, 0)"))
      return "transparent";
    if (/^#[0-9a-f]{3,8}$/i.test(val)) return val;
    const hexMatch = val.match(/#[0-9a-f]{6}|#[0-9a-f]{3}/i);
    if (hexMatch) return hexMatch[0];
    const match = val.match(/\d+/g);
    if (!match || match.length < 3) return val;
    const r = parseInt(match[0], 10).toString(16).padStart(2, "0");
    const g = parseInt(match[1], 10).toString(16).padStart(2, "0");
    const b = parseInt(match[2], 10).toString(16).padStart(2, "0");
    return `#${r}${g}${b}`;
  };

  const updateColorFieldDisplay = (propEl: Element, val: string) => {
    const hex = rgbToHex(val);
    const inputEl = propEl.querySelector<HTMLInputElement>(
      '.gjs-field-color input:not([type="color"]), .gjs-field input:not([type="color"])'
    );
    if (inputEl && hex) {
      inputEl.value = hex;
    }
    const colorPickerBox = propEl.querySelector<HTMLElement>(
      ".gjs-field-color-picker, .gjs-colorp-c"
    );
    if (colorPickerBox) {
      const innerSquare =
        colorPickerBox.querySelector<HTMLElement>(".gjs-colorp-m");
      if (hex === "transparent" || hex === "none") {
        colorPickerBox.style.backgroundImage = "";
        colorPickerBox.style.backgroundColor = "transparent";
        if (innerSquare) innerSquare.style.backgroundColor = "transparent";
      } else if (hex) {
        colorPickerBox.style.backgroundImage = "none";
        colorPickerBox.style.backgroundColor = hex;
        if (innerSquare) innerSquare.style.backgroundColor = hex;
      }
    }
    const nativePicker = propEl.querySelector<HTMLInputElement>(
      'input[type="color"]'
    );
    if (nativePicker && hex && /^#[0-9a-f]{6}$/i.test(hex)) {
      nativePicker.value = hex;
    }
  };

  const autoPairHalfProperties = () => {
    const propsEls = document.querySelectorAll(
      "#storefront-gjs-styles .gjs-sm-property"
    );
    propsEls.forEach((propEl) => {
      const nameEl =
        propEl.querySelector(".gjs-sm-label") ??
        propEl.querySelector(".gjs-sm-property__name");
      const rawTitle = nameEl?.textContent?.trim().toLowerCase() ?? "";
      const isComposite =
        propEl.classList.contains("gjs-sm-composite") ||
        propEl.querySelector(".gjs-sm-composite") !== null;

      // Properties that MUST remain full width (1 column)
      const isFullWidth =
        isComposite ||
        !rawTitle ||
        rawTitle.includes("warna") ||
        rawTitle.includes("color") ||
        rawTitle.includes("border") ||
        rawTitle.includes("sudut") ||
        rawTitle.includes("radius") ||
        rawTitle.includes("background") ||
        rawTitle.includes("flex direction") ||
        rawTitle.includes("justify content") ||
        rawTitle.includes("align items") ||
        rawTitle.includes("align content") ||
        rawTitle.includes("text align") ||
        rawTitle.includes("text decoration") ||
        rawTitle.includes("text transform") ||
        rawTitle.includes("display") ||
        rawTitle.includes("position") ||
        rawTitle.includes("float") ||
        rawTitle.includes("overflow") ||
        rawTitle.includes("box shadow") ||
        rawTitle.includes("transform") ||
        rawTitle.includes("itemsjson") ||
        rawTitle.includes("slidesjson") ||
        rawTitle.includes("image") ||
        rawTitle.includes("shadow");

      if (!isFullWidth) {
        propEl.classList.add("gjs-sm-property--half");
      } else {
        propEl.classList.remove("gjs-sm-property--half");
      }
    });
  };

  const enhanceColorFields = () => {
    autoPairHalfProperties();
    const selected = editor.getSelected();
    const selectedStyle = (selected?.getStyle?.() ?? {}) as Record<
      string,
      string
    >;
    const selectedEl = selected?.getEl?.();

    const propsEls = document.querySelectorAll(
      "#storefront-gjs-styles .gjs-sm-property"
    );
    propsEls.forEach((propEl) => {
      const nameEl =
        propEl.querySelector(".gjs-sm-label") ??
        propEl.querySelector(".gjs-sm-property__name");
      const title = nameEl?.textContent?.trim() || "";
      const isColorProp =
        title.toLowerCase().includes("warna") ||
        title.toLowerCase().includes("color") ||
        title === "Warna Background" ||
        title === "Warna Teks" ||
        title === "Warna Border";

      if (!title || !isColorProp) return;

      const field =
        propEl.querySelector(".gjs-field-color") ||
        propEl.querySelector(".gjs-field");
      if (!field) return;

      // Sync current selected style value into input display
      if (selected) {
        let activeVal = "";
        const iframeWin =
          selectedEl?.ownerDocument?.defaultView || editor.Canvas?.getWindow?.();
        const computedStyle =
          iframeWin && selectedEl
            ? iframeWin.getComputedStyle(selectedEl)
            : null;

        if (title.includes("Background")) {
          activeVal =
            selectedStyle["background-color"] || selectedStyle.background || "";
          if ((!activeVal || activeVal === "transparent") && computedStyle) {
            const computedBg = computedStyle.backgroundColor;
            if (
              computedBg &&
              computedBg !== "rgba(0, 0, 0, 0)" &&
              computedBg !== "transparent"
            ) {
              activeVal = computedBg;
            }
          }
        } else if (title.includes("Teks") || title.toLowerCase().includes("text")) {
          activeVal = selectedStyle.color || "";
          if (!activeVal && computedStyle) {
            activeVal = computedStyle.color;
          }
        } else if (title.includes("Border")) {
          activeVal = selectedStyle["border-color"] || "";
          if (!activeVal && computedStyle) {
            activeVal = computedStyle.borderColor;
          }
        }
        if (activeVal) {
          updateColorFieldDisplay(propEl, activeVal);
        }
      }

      if ((propEl as HTMLElement).dataset.swatchesAdded === "true") {
        return;
      }
      (propEl as HTMLElement).dataset.swatchesAdded = "true";

      const textInput = field.querySelector<HTMLInputElement>(
        'input:not([type="color"])'
      );
      if (textInput && !textInput.dataset.colorInputBound) {
        textInput.dataset.colorInputBound = "true";
        textInput.addEventListener("change", (e) => {
          const val = (e.target as HTMLInputElement).value.trim();
          const activeSelected = editor.getSelected();
          if (activeSelected && val) {
            if (title.includes("Background")) {
              activeSelected.addStyle({
                "background-color": val,
                background: val,
              });
            } else if (title.includes("Teks") || title.toLowerCase().includes("text")) {
              activeSelected.addStyle({ color: val });
            } else {
              activeSelected.addStyle({ "border-color": val });
            }
            updateColorFieldDisplay(propEl, val);
            markDirty();
          }
        });
      }

      // Clean up old custom swatches to prevent duplicates
      propEl
        .querySelectorAll(".gjs-custom-color-swatches")
        .forEach((el) => el.remove());

      const colorPickerBox =
        field.querySelector<HTMLElement>(".gjs-field-color-picker") ||
        field.querySelector<HTMLElement>(".gjs-colorp-c");
      if (colorPickerBox) {
        let nativePicker = field.querySelector<HTMLInputElement>(
          "input.gjs-native-color-picker"
        );
        if (!nativePicker) {
          nativePicker = document.createElement("input");
          nativePicker.type = "color";
          nativePicker.className = "gjs-native-color-picker";
          // Anchor on the left of the field so popup expands into the sidebar and is NEVER cut off by the right edge
          nativePicker.style.cssText =
            "position: absolute !important; top: 4px !important; left: 8px !important; width: 24px !important; height: 24px !important; opacity: 0 !important; pointer-events: none !important; margin: 0 !important; padding: 0 !important; border: none !important; z-index: 1 !important; display: block !important; visibility: visible !important;";
          field.appendChild(nativePicker);

          nativePicker.addEventListener("input", (e) => {
            const val = (e.target as HTMLInputElement).value;
            const activeSelected = editor.getSelected();
            if (activeSelected) {
              if (title.includes("Background")) {
                activeSelected.addStyle({
                  "background-color": val,
                  background: val,
                });
              } else if (
                title.includes("Teks") ||
                title.toLowerCase().includes("text")
              ) {
                activeSelected.addStyle({ color: val });
              } else {
                activeSelected.addStyle({ "border-color": val });
              }
              updateColorFieldDisplay(propEl, val);
              markDirty();
            }
          });
        }

        const currentValue = field.querySelector<HTMLInputElement>(
          'input:not([type="color"])'
        )?.value;
        if (currentValue && /^#[0-9a-f]{6}$/i.test(currentValue)) {
          nativePicker.value = currentValue;
        }

        colorPickerBox.onclick = (e) => {
          e.preventDefault();
          e.stopPropagation();
          nativePicker.click();
        };
      }

      const swatches = document.createElement("div");
      swatches.className = "gjs-custom-color-swatches";
      swatches.style.cssText =
        "display: flex; gap: 4px; margin-top: 6px; flex-wrap: wrap; align-items: center;";

      const colorPresets = [
        {
          name: "Transparan",
          value: "transparent",
          label: "No BG · Transparan",
        },
        {
          name: "Putih",
          value: "#ffffff",
          color: "#ffffff",
          border: "#cbd5e1",
        },
        { name: "Gelap", value: "#0f172a", color: "#0f172a" },
        { name: "Biru", value: "#2563eb", color: "#2563eb" },
        { name: "Hijau", value: "#10b981", color: "#10b981" },
        { name: "Ungu", value: "#8b5cf6", color: "#8b5cf6" },
        { name: "Merah", value: "#ef4444", color: "#ef4444" },
      ];

      colorPresets.forEach((preset) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.title = preset.name;
        if (preset.label) {
          btn.textContent = preset.label;
          btn.style.cssText =
            "font-size: 10px; padding: 2px 8px; border: 1px solid #cbd5e1; border-radius: 4px; background: #ffffff; color: #0f172a; cursor: pointer; font-weight: 700; transition: all 0.15s;";
        } else {
          btn.style.cssText = `width: 20px; height: 20px; border-radius: 4px; background: ${preset.color}; border: 1px solid ${preset.border || "transparent"}; cursor: pointer; transition: transform 0.15s;`;
        }

        btn.onclick = (e) => {
          e.preventDefault();
          e.stopPropagation();
          const activeSelected = editor.getSelected();
          if (activeSelected) {
            if (title.includes("Background")) {
              if (preset.value === "transparent") {
                activeSelected.addStyle({
                  "background-color": "transparent",
                  background: "none",
                });
              } else {
                activeSelected.addStyle({
                  "background-color": preset.value,
                  background: preset.value,
                });
              }
            } else if (title.includes("Teks") || title.toLowerCase().includes("text")) {
              activeSelected.addStyle({ color: preset.value });
            } else {
              activeSelected.addStyle({ "border-color": preset.value });
            }
            updateColorFieldDisplay(propEl, preset.value);
            markDirty();
          }
        };
        swatches.appendChild(btn);
      });

      propEl.appendChild(swatches);
    });
  };

  const enhanceTraitFields = () => {
    const mount = document.getElementById("storefront-gjs-traits");
    if (!mount) return;

    const allInputs = mount.querySelectorAll<HTMLElement>(
      "input:not([type='color']), select, textarea"
    );
    allInputs.forEach((fieldNode) => {
      const inputEl = fieldNode as HTMLInputElement;
      const parentRow =
        inputEl.closest<HTMLElement>(
          ".gjs-trt-trait, .gjs-field, [class*='trait'], [class*='gjs-trt']"
        ) || inputEl.parentElement;
      const labelEl =
        parentRow?.querySelector(
          ".gjs-trt-trait__label, .gjs-label, label"
        ) || parentRow;
      const text = (
        labelEl?.textContent ||
        parentRow?.textContent ||
        ""
      ).toLowerCase();
      const nameAttr = inputEl.name || inputEl.getAttribute("name") || "";
      const isColorTrait =
        text.includes("warna") ||
        text.includes("color") ||
        nameAttr.toLowerCase().includes("color");

      if (isColorTrait && inputEl.tagName.toLowerCase() === "input") {
        const colorInput = inputEl as HTMLInputElement;
        const fieldEl =
          colorInput.closest<HTMLElement>(
            ".gjs-field, .gjs-trt-trait__value"
          ) || colorInput.parentElement;
        if (fieldEl && !fieldEl.querySelector(".trait-native-color-picker")) {
          fieldEl.style.position = "relative";
          const nativePicker = document.createElement("input");
          nativePicker.type = "color";
          nativePicker.className = "trait-native-color-picker";
          nativePicker.style.cssText =
            "position: absolute !important; top: 4px !important; left: 8px !important; width: 24px !important; height: 24px !important; opacity: 0 !important; pointer-events: none !important; margin: 0 !important; padding: 0 !important; border: none !important; z-index: 1 !important; display: block !important; visibility: visible !important;";

          if (/^#[0-9a-f]{6}$/i.test(colorInput.value)) {
            nativePicker.value = colorInput.value;
          }

          const triggerBox = document.createElement("div");
          triggerBox.className = "trait-color-trigger-box";
          triggerBox.style.cssText =
            "width: 24px; height: 24px; border: 1px solid #cbd5e1; border-radius: 4px; margin-left: 6px; cursor: pointer; flex-shrink: 0;";
          if (colorInput.value) triggerBox.style.backgroundColor = colorInput.value;

          triggerBox.onclick = (e) => {
            e.preventDefault();
            e.stopPropagation();
            nativePicker.click();
          };

          nativePicker.addEventListener("input", (e) => {
            const val = (e.target as HTMLInputElement).value;
            colorInput.value = val;
            triggerBox.style.backgroundColor = val;
            colorInput.dispatchEvent(new Event("change", { bubbles: true }));
            markDirty();
          });

          colorInput.addEventListener("change", () => {
            if (/^#[0-9a-f]{6}$/i.test(colorInput.value)) {
              nativePicker.value = colorInput.value;
              triggerBox.style.backgroundColor = colorInput.value;
            }
          });

          fieldEl.style.display = "flex";
          fieldEl.style.alignItems = "center";
          fieldEl.appendChild(nativePicker);
          fieldEl.appendChild(triggerBox);
        }
      }
    });
  };

  const enhanceAll = () => {
    enhanceColorFields();
    enhanceTraitFields();
  };

  return enhanceAll;
}

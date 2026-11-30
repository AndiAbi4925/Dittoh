"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useState } from "react";
import {
  ASCII_DITHER_MODES,
  ASCII_PALETTES,
  ASCII_PRESETS,
  ASCII_RECIPES,
  resolveEffectiveDitherMode,
  resolveEffectsConfig,
  resolvePresetRamp,
} from "@/lib/ascii/presets";
import type {
  AsciiColorMode,
  AsciiConversionSettings,
  AsciiDitherMode,
  AsciiEffectsConfig,
  AsciiPaletteId,
  AsciiRecipeDefinition,
} from "@/lib/ascii/types";
import { isValidHexColor, normalizeHexColor } from "@/lib/media/colors";

interface AsciiControlsPanelProps {
  settings: AsciiConversionSettings;
  settingsEpoch: number;
  onChange: (next: AsciiConversionSettings) => void;
  onReset: () => void;
  onUndo?: () => void;
  onRedo?: () => void;
  canUndo?: boolean;
  canRedo?: boolean;
  onShuffle?: () => void;
  onApplyRecipe?: (recipe: AsciiRecipeDefinition) => void;
  showEffectsControls?: boolean;
}

interface HexInputControlProps {
  label: string;
  value: string;
  disabled?: boolean;
  onValidHex: (hex: string) => void;
}

function HexInputControl({
  label,
  value,
  disabled = false,
  onValidHex,
}: HexInputControlProps) {
  const [draft, setDraft] = useState(value);
  const valid = isValidHexColor(draft);

  const handleChange = (raw: string) => {
    setDraft(raw);
    const normalized = normalizeHexColor(raw);
    if (normalized) {
      onValidHex(normalized);
    }
  };

  return (
    <div className="space-y-1.5">
      <span className="block text-xs text-[#525252]">{label}</span>
      <div className="flex items-center gap-2">
        <input
          type="color"
          aria-label={`${label} color picker`}
          disabled={disabled}
          value={normalizeHexColor(value) ?? "#000000"}
          onChange={(e) => handleChange(e.target.value)}
          className="h-9 w-10 shrink-0 cursor-pointer border border-[#d4d4d4] bg-[#ffffff] p-0.5 disabled:opacity-40"
        />
        <input
          type="text"
          aria-label={`${label} hex value`}
          disabled={disabled}
          value={draft}
          onChange={(e) => handleChange(e.target.value)}
          onBlur={() => {
            if (!isValidHexColor(draft)) {
              setDraft(value);
            }
          }}
          maxLength={7}
          placeholder="#000000"
          className={`w-full border px-2.5 py-2 font-mono text-xs text-[#000000] disabled:bg-[#f4f4f4] disabled:opacity-40 ${
            valid ? "border-[#d4d4d4]" : "border-[#d71921]"
          }`}
        />
      </div>
    </div>
  );
}

export function AsciiControlsPanel({
  settings,
  settingsEpoch,
  onChange,
  onReset,
  onUndo,
  onRedo,
  canUndo = false,
  canRedo = false,
  onShuffle,
  onApplyRecipe,
  showEffectsControls = true,
}: AsciiControlsPanelProps) {
  const [showEffects, setShowEffects] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const shouldReduceMotion = useReducedMotion();

  const patch = (partial: Partial<AsciiConversionSettings>) => {
    onChange({ ...settings, ...partial });
  };

  const activeDitherMode = resolveEffectiveDitherMode(settings);
  const activePaletteId: AsciiPaletteId = settings.paletteId ?? "none";
  const effects = resolveEffectsConfig(settings.effects);
  const activeFxCount =
    (effects.backdropOpacity > 0 ? 1 : 0) +
    (effects.scanlines > 0 ? 1 : 0) +
    (effects.glow > 0 ? 1 : 0) +
    (effects.vignette > 0 ? 1 : 0) +
    (effects.grain > 0 ? 1 : 0);

  const patchEffects = (partial: Partial<AsciiEffectsConfig>) => {
    patch({
      effects: {
        ...effects,
        ...partial,
      },
    });
  };

  const setDitherMode = (mode: AsciiDitherMode) => {
    patch({
      ditherMode: mode,
      dithering: mode !== "none",
    });
  };

  const activeRampPreview = resolvePresetRamp(
    settings.presetId,
    settings.customCharacters
  ).join("");

  return (
    <div className="border border-[#d4d4d4] bg-[#ffffff] p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e5e5e5] pb-3.5">
        <h2 className="font-sans text-lg font-medium text-[#000000]">
          Look &amp; Style
        </h2>

        <div className="flex flex-wrap items-center gap-1.5">
          {onUndo && (
            <button
              type="button"
              disabled={!canUndo}
              onClick={onUndo}
              aria-label="Undo style change"
              className="dittoh-btn border border-[#d4d4d4] bg-[#ffffff] px-2.5 py-1.5 font-mono text-[11px] text-[#000000] hover:border-[#000000] disabled:opacity-35"
            >
              Undo
            </button>
          )}
          {onRedo && (
            <button
              type="button"
              disabled={!canRedo}
              onClick={onRedo}
              aria-label="Redo style change"
              className="dittoh-btn border border-[#d4d4d4] bg-[#ffffff] px-2.5 py-1.5 font-mono text-[11px] text-[#000000] hover:border-[#000000] disabled:opacity-35"
            >
              Redo
            </button>
          )}
          {onShuffle && (
            <button
              type="button"
              onClick={onShuffle}
              className="dittoh-btn border border-[#000000] bg-[#ffffff] px-2.5 py-1.5 font-mono text-[11px] text-[#000000] hover:border-[#d71921] hover:bg-[#d71921] hover:text-[#ffffff]"
            >
              Shuffle
            </button>
          )}
          <button
            type="button"
            onClick={onReset}
            className="dittoh-btn border border-[#d4d4d4] bg-[#ffffff] px-2.5 py-1.5 text-[11px] text-[#000000] hover:border-[#000000]"
          >
            Reset
          </button>
        </div>
      </div>

      <div className="mt-5 space-y-5">
        {onApplyRecipe && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#000000]">
                Quick recipes
              </span>
              <span className="font-mono text-[10px] text-[#525252]">
                One-click looks
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {ASCII_RECIPES.map((recipe) => (
                <button
                  key={recipe.id}
                  type="button"
                  title={recipe.tagline}
                  onClick={() => onApplyRecipe(recipe)}
                  className="dittoh-btn inline-flex items-center gap-1.5 border border-[#d4d4d4] bg-[#f4f4f4] px-2.5 py-1.5 font-mono text-[11px] text-[#000000] hover:border-[#000000] hover:bg-[#ffffff]"
                >
                  <span
                    aria-hidden="true"
                    data-theme-preserve="true"
                    className="inline-block h-2 w-2 rounded-[1px]"
                    style={{ backgroundColor: recipe.accentHex }}
                  />
                  <span>{recipe.label}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#000000]">
              Character style
            </span>
            <span className="max-w-[160px] truncate font-mono text-[11px] text-[#525252]">
              {activeRampPreview}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
            {ASCII_PRESETS.map((preset) => {
              const active = settings.presetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  title={preset.description}
                  aria-pressed={active}
                  onClick={() => patch({ presetId: preset.id })}
                  className={`dittoh-btn flex items-center justify-between gap-1 border px-2.5 py-2 text-left text-[11px] ${
                    active
                      ? "border-[#000000] bg-[#000000] text-[#ffffff]"
                      : "border-[#d4d4d4] bg-[#ffffff] text-[#000000] hover:border-[#000000]"
                  }`}
                >
                  <span className="truncate">{preset.label}</span>
                  {preset.badge && (
                    <span
                      className={`shrink-0 font-mono text-[9px] ${
                        active ? "text-[#d71921]" : "text-[#525252]"
                      }`}
                    >
                      {preset.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <label htmlFor="ascii-columns-range" className="font-medium text-[#000000]">
              Detail
            </label>
            <span className="font-mono text-[#525252]">{settings.columns} wide</span>
          </div>
          <input
            id="ascii-columns-range"
            type="range"
            min={16}
            max={260}
            step={2}
            value={settings.columns}
            onChange={(e) => patch({ columns: Number(e.target.value) })}
            className="w-full accent-[#d71921]"
          />
          <div className="flex justify-between font-mono text-[10px] text-[#525252]">
            <span>Simple</span>
            <span>Balanced</span>
            <span>Detailed</span>
          </div>
        </div>

        <div className="space-y-2.5">
          <span className="block text-xs font-medium text-[#000000]">Colors</span>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { id: "monochrome", label: "Black & White" },
                { id: "original", label: "Photo Colors" },
                { id: "custom", label: "Custom" },
              ] as const
            ).map((mode: { id: AsciiColorMode; label: string }) => {
              const active =
                activePaletteId === "none" && settings.colorMode === mode.id;
              return (
                <button
                  key={mode.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => patch({ colorMode: mode.id, paletteId: "none" })}
                  className={`dittoh-btn border px-2 py-2 text-[11px] ${
                    active
                      ? "border-[#000000] bg-[#000000] text-[#ffffff]"
                      : "border-[#d4d4d4] bg-[#ffffff] text-[#000000] hover:border-[#000000]"
                  }`}
                >
                  {mode.label}
                </button>
              );
            })}
          </div>

          <div className="space-y-1.5 pt-1">
            <span className="block font-mono text-[10px] uppercase tracking-wider text-[#525252]">
              Palettes
            </span>
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
              {ASCII_PALETTES.map((pal) => {
                const active = activePaletteId === pal.id;
                return (
                  <button
                    key={pal.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() =>
                      patch({
                        paletteId: pal.id,
                        colorMode:
                          pal.id === "none" ? settings.colorMode : "custom",
                      })
                    }
                    className={`dittoh-btn flex flex-col items-start gap-1 border px-2 py-1.5 text-left ${
                      active
                        ? "border-[#000000] bg-[#000000] text-[#ffffff]"
                        : "border-[#d4d4d4] bg-[#ffffff] text-[#000000] hover:border-[#000000]"
                    }`}
                  >
                    <span className="truncate font-mono text-[10px]">
                      {pal.label}
                    </span>
                    <span className="flex w-full gap-0.5" aria-hidden="true">
                      {pal.swatches.map((hex, i) => (
                        <span
                          key={`${pal.id}-${i}`}
                          data-theme-preserve="true"
                          className="h-1.5 flex-1 border border-black/15"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {activePaletteId === "none" && settings.colorMode === "custom" && (
            <div className="grid grid-cols-1 gap-3 border border-[#e5e5e5] bg-[#f4f4f4] p-3 sm:grid-cols-2">
              <HexInputControl
                key={`fg-${settingsEpoch}`}
                label="Text color"
                value={settings.customForegroundHex}
                onValidHex={(hex) => patch({ customForegroundHex: hex })}
              />
              <HexInputControl
                key={`bg-${settingsEpoch}`}
                label="Background color"
                value={settings.customBackgroundHex}
                disabled={settings.transparentBackground}
                onValidHex={(hex) => patch({ customBackgroundHex: hex })}
              />
            </div>
          )}

          {activePaletteId === "none" && settings.colorMode === "original" && (
            <div className="border border-[#e5e5e5] bg-[#f4f4f4] p-3">
              <HexInputControl
                key={`orig-bg-${settingsEpoch}`}
                label="Background color"
                value={settings.customBackgroundHex}
                disabled={settings.transparentBackground}
                onValidHex={(hex) => patch({ customBackgroundHex: hex })}
              />
            </div>
          )}
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-[#000000]">Smooth shading (dither)</span>
            <span className="font-mono text-[10px] text-[#525252]">
              {ASCII_DITHER_MODES.find((m) => m.id === activeDitherMode)?.hint}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-5">
            {ASCII_DITHER_MODES.map((mode) => {
              const active = activeDitherMode === mode.id;
              return (
                <button
                  key={mode.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setDitherMode(mode.id)}
                  className={`dittoh-btn border px-2 py-1.5 font-mono text-[10px] ${
                    active
                      ? "border-[#000000] bg-[#000000] text-[#ffffff]"
                      : "border-[#d4d4d4] bg-[#ffffff] text-[#000000] hover:border-[#000000]"
                  }`}
                >
                  {mode.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <label className="flex cursor-pointer items-center justify-between gap-3 border border-[#e5e5e5] bg-[#f4f4f4] px-3 py-2.5">
            <span className="text-xs text-[#000000]">Flip light &amp; dark</span>
            <input
              type="checkbox"
              checked={settings.invert}
              onChange={(e) => patch({ invert: e.target.checked })}
              className="h-4 w-4 accent-[#d71921]"
            />
          </label>

          <label className="flex cursor-pointer items-center justify-between gap-3 border border-[#e5e5e5] bg-[#f4f4f4] px-3 py-2.5">
            <span className="text-xs text-[#000000]">Transparent background</span>
            <input
              type="checkbox"
              checked={settings.transparentBackground}
              onChange={(e) => patch({ transparentBackground: e.target.checked })}
              className="h-4 w-4 accent-[#d71921]"
            />
          </label>
        </div>

        {showEffectsControls && (
          <div className="border-t border-[#e5e5e5] pt-4">
            <button
              type="button"
              aria-expanded={showEffects}
              onClick={() => setShowEffects((prev) => !prev)}
              className="dittoh-btn flex w-full items-center justify-between border border-[#d4d4d4] bg-[#ffffff] px-3.5 py-2.5 text-xs text-[#000000] hover:border-[#000000] hover:bg-[#f4f4f4]"
            >
              <span className="inline-flex items-center gap-2">
                <span>Backdrop &amp; Effects</span>
                {activeFxCount > 0 && (
                  <span className="bg-[#d71921] px-1.5 py-0.5 font-mono text-[10px] text-[#ffffff]">
                    {activeFxCount} ON
                  </span>
                )}
              </span>
              <span className="font-mono text-[#d71921]">
                {showEffects ? "Hide" : "Show"}
              </span>
            </button>

            <AnimatePresence initial={false}>
              {showEffects && (
                <motion.div
                  initial={shouldReduceMotion ? false : { opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={shouldReduceMotion ? undefined : { opacity: 0, height: 0 }}
                  transition={{ duration: shouldReduceMotion ? 0 : 0.18 }}
                  className="overflow-hidden"
                >
                  <div className="mt-3 grid grid-cols-1 gap-3.5 border border-[#e5e5e5] bg-[#f4f4f4] p-4 sm:grid-cols-2">
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <label htmlFor="fx-backdrop-opacity">Photo backdrop</label>
                        <span className="font-mono">{effects.backdropOpacity}%</span>
                      </div>
                      <input
                        id="fx-backdrop-opacity"
                        type="range"
                        min={0}
                        max={85}
                        step={5}
                        value={effects.backdropOpacity}
                        onChange={(e) =>
                          patchEffects({ backdropOpacity: Number(e.target.value) })
                        }
                        className="w-full accent-[#d71921]"
                      />
                    </div>

                    <div className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <label htmlFor="fx-backdrop-blur">Backdrop softness</label>
                        <span className="font-mono">{effects.backdropBlurPx} px</span>
                      </div>
                      <input
                        id="fx-backdrop-blur"
                        type="range"
                        min={0}
                        max={28}
                        step={2}
                        value={effects.backdropBlurPx}
                        onChange={(e) =>
                          patchEffects({ backdropBlurPx: Number(e.target.value) })
                        }
                        className="w-full accent-[#d71921]"
                      />
                    </div>

                    <div className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <label htmlFor="fx-scanlines">CRT scanlines</label>
                        <span className="font-mono">{effects.scanlines}%</span>
                      </div>
                      <input
                        id="fx-scanlines"
                        type="range"
                        min={0}
                        max={100}
                        step={4}
                        value={effects.scanlines}
                        onChange={(e) =>
                          patchEffects({ scanlines: Number(e.target.value) })
                        }
                        className="w-full accent-[#d71921]"
                      />
                    </div>

                    <div className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <label htmlFor="fx-glow">Phosphor glow</label>
                        <span className="font-mono">{effects.glow}%</span>
                      </div>
                      <input
                        id="fx-glow"
                        type="range"
                        min={0}
                        max={100}
                        step={4}
                        value={effects.glow}
                        onChange={(e) =>
                          patchEffects({ glow: Number(e.target.value) })
                        }
                        className="w-full accent-[#d71921]"
                      />
                    </div>

                    <div className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <label htmlFor="fx-vignette">Vignette</label>
                        <span className="font-mono">{effects.vignette}%</span>
                      </div>
                      <input
                        id="fx-vignette"
                        type="range"
                        min={0}
                        max={100}
                        step={5}
                        value={effects.vignette}
                        onChange={(e) =>
                          patchEffects({ vignette: Number(e.target.value) })
                        }
                        className="w-full accent-[#d71921]"
                      />
                    </div>

                    <div className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <label htmlFor="fx-grain">Film grain</label>
                        <span className="font-mono">{effects.grain}%</span>
                      </div>
                      <input
                        id="fx-grain"
                        type="range"
                        min={0}
                        max={100}
                        step={5}
                        value={effects.grain}
                        onChange={(e) =>
                          patchEffects({ grain: Number(e.target.value) })
                        }
                        className="w-full accent-[#d71921]"
                      />
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}

        <div className="border-t border-[#e5e5e5] pt-4">
          <button
            type="button"
            aria-expanded={showAdvanced}
            onClick={() => setShowAdvanced((prev) => !prev)}
            className="dittoh-btn flex w-full items-center justify-between border border-[#d4d4d4] bg-[#ffffff] px-3.5 py-2.5 text-xs text-[#000000] hover:border-[#000000] hover:bg-[#f4f4f4]"
          >
            <span>More options</span>
            <span className="font-mono text-[#d71921]">
              {showAdvanced ? "Hide" : "Show"}
            </span>
          </button>

          <AnimatePresence initial={false}>
            {showAdvanced && (
              <motion.div
                initial={shouldReduceMotion ? false : { opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={shouldReduceMotion ? undefined : { opacity: 0, height: 0 }}
                transition={{ duration: shouldReduceMotion ? 0 : 0.18 }}
                className="overflow-hidden"
              >
                <div className="mt-4 space-y-4 border border-[#e5e5e5] bg-[#f4f4f4] p-4">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label
                        htmlFor="ascii-custom-chars"
                        className="text-xs text-[#000000]"
                      >
                        Custom characters (light to dark)
                      </label>
                      {settings.presetId !== "custom" && (
                        <button
                          type="button"
                          onClick={() => patch({ presetId: "custom" })}
                          className="font-mono text-[10px] text-[#d71921] underline"
                        >
                          Use custom
                        </button>
                      )}
                    </div>
                    <input
                      id="ascii-custom-chars"
                      type="text"
                      maxLength={128}
                      value={settings.customCharacters}
                      onChange={(e) =>
                        patch({
                          presetId: "custom",
                          customCharacters: e.target.value,
                        })
                      }
                      placeholder=" .:+*#%@"
                      className="w-full border border-[#d4d4d4] bg-[#ffffff] px-3 py-2 font-mono text-xs text-[#000000]"
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <label htmlFor="ascii-font-size">Text size</label>
                        <span className="font-mono">{settings.fontSizePx} px</span>
                      </div>
                      <input
                        id="ascii-font-size"
                        type="range"
                        min={6}
                        max={28}
                        step={1}
                        value={settings.fontSizePx}
                        onChange={(e) =>
                          patch({ fontSizePx: Number(e.target.value) })
                        }
                        className="w-full accent-[#d71921]"
                      />
                    </div>

                    <div className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <label htmlFor="ascii-char-spacing">Letter spacing</label>
                        <span className="font-mono">
                          {settings.characterSpacingPx.toFixed(1)} px
                        </span>
                      </div>
                      <input
                        id="ascii-char-spacing"
                        type="range"
                        min={0}
                        max={10}
                        step={0.5}
                        value={settings.characterSpacingPx}
                        onChange={(e) =>
                          patch({ characterSpacingPx: Number(e.target.value) })
                        }
                        className="w-full accent-[#d71921]"
                      />
                    </div>

                    <div className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <label htmlFor="ascii-aspect">Height balance</label>
                        <span className="font-mono">
                          {settings.aspectRatioCorrection.toFixed(2)}
                        </span>
                      </div>
                      <input
                        id="ascii-aspect"
                        type="range"
                        min={0.3}
                        max={1.1}
                        step={0.02}
                        value={settings.aspectRatioCorrection}
                        onChange={(e) =>
                          patch({ aspectRatioCorrection: Number(e.target.value) })
                        }
                        className="w-full accent-[#d71921]"
                      />
                    </div>

                    <div className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <label htmlFor="ascii-brightness">Brightness</label>
                        <span className="font-mono">{settings.brightness}</span>
                      </div>
                      <input
                        id="ascii-brightness"
                        type="range"
                        min={-80}
                        max={80}
                        step={2}
                        value={settings.brightness}
                        onChange={(e) =>
                          patch({ brightness: Number(e.target.value) })
                        }
                        className="w-full accent-[#d71921]"
                      />
                    </div>

                    <div className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <label htmlFor="ascii-contrast">Contrast</label>
                        <span className="font-mono">{settings.contrast}</span>
                      </div>
                      <input
                        id="ascii-contrast"
                        type="range"
                        min={-80}
                        max={80}
                        step={2}
                        value={settings.contrast}
                        onChange={(e) =>
                          patch({ contrast: Number(e.target.value) })
                        }
                        className="w-full accent-[#d71921]"
                      />
                    </div>

                    <div className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <label htmlFor="ascii-gamma">Midtones</label>
                        <span className="font-mono">{settings.gamma.toFixed(2)}</span>
                      </div>
                      <input
                        id="ascii-gamma"
                        type="range"
                        min={0.3}
                        max={2.6}
                        step={0.05}
                        value={settings.gamma}
                        onChange={(e) => patch({ gamma: Number(e.target.value) })}
                        className="w-full accent-[#d71921]"
                      />
                    </div>
                  </div>

                  <div className="space-y-1 border-t border-[#e5e5e5] pt-3">
                    <div className="flex justify-between text-xs">
                      <label htmlFor="ascii-alpha">Transparency cutoff</label>
                      <span className="font-mono">{settings.alphaThreshold}</span>
                    </div>
                    <input
                      id="ascii-alpha"
                      type="range"
                      min={0}
                      max={240}
                      step={4}
                      value={settings.alphaThreshold}
                      onChange={(e) =>
                        patch({ alphaThreshold: Number(e.target.value) })
                      }
                      className="w-full accent-[#d71921]"
                    />
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

import { SliderList, SettingsConfigButtonList } from "@/components";
import { pickConfig, useStore } from "@/store";
import {
  CheckCircleIcon,
  DesktopIcon,
  HardDriveIcon,
  KeyIcon,
  MoonIcon,
  ShieldCheckIcon,
  SunIcon,
  type Icon,
} from "@phosphor-icons/react";
import { type ConfigPatch, type InitialStateType } from "@types";
import { toast, type ThemeMode } from "ono-react-element";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { CommonCard } from "./CommonCard";

const buttonClass =
  "flex h-8 items-center gap-1.5 px-2.5 rounded-[9px] border border-line-200 bg-surface-base text-[12px] font-500 text-ink-700 cursor-pointer transition-colors hover:border-line-300 hover:bg-surface-subtle";

const themeOptions: {
  value: ThemeMode;
  label: string;
  Icon: Icon;
}[] = [
  { value: "light", label: "浅色", Icon: SunIcon },
  { value: "dark", label: "深色", Icon: MoonIcon },
  { value: "system", label: "跟随系统", Icon: DesktopIcon },
];

const languageOptions: { value: string; label: string }[] = [
  { value: "zh", label: "中文" },
  { value: "en", label: "English" },
];

export default () => {
  const { i18n } = useTranslation();
  const { theme, language, encryptionPassphrase, modelList, defaultModel } =
    useStore([
      "theme",
      "language",
      "encryptionPassphrase",
      "modelList",
      "defaultModel",
    ]);

  const [passphrase, setPassphrase] = useState(encryptionPassphrase);
  const [savingPassphrase, setSavingPassphrase] = useState(false);

  useEffect(() => {
    setPassphrase(encryptionPassphrase);
  }, [encryptionPassphrase]);

  const themeIndex = Math.max(
    0,
    themeOptions.findIndex(({ value }) => value === theme),
  );
  const languageIndex = Math.max(
    0,
    languageOptions.findIndex(({ value }) => value === language),
  );

  const changeTheme = (next: ThemeMode) => {
    if (next === theme) return;

    useStore.setState({ theme: next });
    window.api.sendState("all", "theme", next);
  };

  const changeLanguage = (next: string) => {
    if (next === language) return;

    i18n.changeLanguage(next);
    useStore.setState({ language: next });
    window.api.sendState("all", "language", next);
  };

  // 修改口令：先用旧口令解出明文，再用新口令重新加密，避免已有 Key 无法解密
  const savePassphrase = async () => {
    const next = passphrase.trim();

    if (!next || next === encryptionPassphrase || savingPassphrase) {
      setPassphrase(encryptionPassphrase);
      return;
    }

    setSavingPassphrase(true);

    try {
      const nextModelList = await Promise.all(
        modelList.map(async (model) => {
          if (!model.apiKey) return model;

          const plain = await window.api.decryptStr(
            encryptionPassphrase,
            model.apiKey,
          );

          return { ...model, apiKey: await window.api.encryptStr(next, plain) };
        }),
      );

      const defaultIndex = modelList.findIndex(
        (item) =>
          item.label === defaultModel.label && item.url === defaultModel.url,
      );
      const nextDefaultModel =
        defaultIndex >= 0 ? nextModelList[defaultIndex] : defaultModel;

      useStore.setState({
        encryptionPassphrase: next,
        modelList: nextModelList,
        defaultModel: nextDefaultModel,
      });
      window.api.sendState("main", "modelList", nextModelList);
      window.api.sendState("main", "defaultModel", nextDefaultModel);
      window.api.sendState("main", "encryptionPassphrase", next);
      toast.success("加密口令已更新");
    } catch {
      setPassphrase(encryptionPassphrase);
      toast.error("原口令无法解密已有 API Key，请检查后重试");
    } finally {
      setSavingPassphrase(false);
    }
  };

  const broadcast = <K extends keyof InitialStateType>(
    type: K,
    data: InitialStateType[K],
  ) => window.api.sendState("all", type, data);

  const importSettings = async () => {
    try {
      const imported = await window.api.importAppConfig();

      if (!imported) return;

      useStore.setState(imported);

      // 广播给其它窗口，让主题、语言、模型等立即生效
      for (const key of Object.keys(imported) as (keyof ConfigPatch)[]) {
        const value = imported[key];
        if (value !== undefined) broadcast(key, value);
      }

      toast.success("配置导入成功");
    } catch {
      toast.error("导入失败：配置文件格式不正确");
    }
  };

  const exportSettings = async () => {
    const config = pickConfig(useStore.getState());

    const filePath = await window.api.exportAppConfig("", config);

    if (filePath) toast.success("导出成功");
  };

  const appearanceList = [
    {
      title: "主题",
      subtitle: "跟随系统时自动匹配系统外观",
      value: (
        <SliderList
          list={themeOptions}
          currentIndex={themeIndex}
          onChange={(value) => changeTheme(value)}
        />
      ),
    },
    {
      title: "语言",
      subtitle: "切换界面文案的显示语言",
      value: (
        <SliderList
          list={languageOptions}
          currentIndex={languageIndex}
          onChange={(value) => changeLanguage(value)}
        />
      ),
    },
  ];

  return (
    <div className="mx-auto w-full max-w-155 px-7.5 pt-6.5 pb-7.5">
      <header className="mb-4.5 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[18px] leading-[1.35] font-600 tracking-[-0.01em] text-ink-900">
            常规设置
          </h1>
          <p className="mt-1.5 text-[12px] leading-[1.7] text-ink-500">
            调整界面外观与显示语言，所有修改会立即生效。
          </p>
        </div>

        <SettingsConfigButtonList
          onImport={importSettings}
          onExport={exportSettings}
        />
      </header>

      <div className="flex flex-col gap-3">
        <CommonCard title="外观" subtitle="选择界面的明暗风格与显示语言">
          {appearanceList.map(({ title, subtitle, value }) => (
            <div
              key={title}
              className="flex items-center justify-between gap-4 border-t border-line-200 px-4 py-3.5"
            >
              <div>
                <p className="text-[12.5px] font-500 text-ink-900">{title}</p>
                <p className="mt-0.75 text-[10.5px] leading-[1.6] text-ink-400">
                  {subtitle}
                </p>
              </div>

              {value}
            </div>
          ))}
        </CommonCard>

        <CommonCard title="数据与隐私" subtitle="选择界面的明暗风格与显示语言">
          <div className="flex items-center justify-between gap-4 px-4 py-3.5">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex size-6.5 shrink-0 items-center justify-center rounded-[7px] bg-surface-subtle text-ink-500">
                <HardDriveIcon size={14} />
              </span>

              <div className="min-w-0">
                <p className="text-[12.5px] font-500 text-ink-900">数据存储</p>
                <p className="mt-0.75 text-[10.5px] leading-[1.6] text-ink-400">
                  会话与配置仅保存在本机
                </p>
              </div>
            </div>

            <span className="shrink-0 rounded-full border border-line-200 bg-surface-subtle px-2 py-0.75 text-[10px] font-500 text-ink-500">
              本地
            </span>
          </div>

          <div className="flex items-center justify-between gap-4 border-t border-line-200 px-4 py-3.5">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex size-6.5 shrink-0 items-center justify-center rounded-[7px] bg-surface-subtle text-ink-500">
                <KeyIcon size={14} />
              </span>

              <div className="min-w-0">
                <p className="text-[12.5px] font-500 text-ink-900">API Key</p>
                <p className="mt-0.75 text-[10.5px] leading-[1.6] text-ink-400">
                  加密口令用于保护 Key，修改后会自动重新加密
                </p>
              </div>
            </div>

            <input
              type="password"
              className="h-7 w-44 shrink-0 rounded-[7px] border border-line-200 bg-surface-base px-2 text-[11px] text-ink-900 outline-none transition placeholder:text-ink-400 focus:border-brand-500/65 focus:shadow-[0_0_0_3px_var(--color-brand-softer)] disabled:opacity-60"
              value={passphrase}
              placeholder="设置加密口令"
              spellCheck={false}
              disabled={savingPassphrase}
              onChange={(event) => setPassphrase(event.target.value)}
              onBlur={savePassphrase}
              onKeyDown={(event) => {
                if (event.key === "Enter") event.currentTarget.blur();
              }}
            />
          </div>

          <div className="flex items-start gap-1.5 border-t border-line-200 px-4 py-2.75 text-[10.5px] leading-[1.6] text-ink-400">
            <ShieldCheckIcon
              size={13}
              className="mt-px shrink-0 text-brand-500"
            />
            <span>
              对话内容仅在你发起请求时发送给所选的模型服务，不会经过任何中转服务器。
            </span>
          </div>
        </CommonCard>
      </div>

      <p className="mt-4 flex items-center justify-center gap-1.5 text-[10.5px] text-ink-400">
        <CheckCircleIcon size={13} className="shrink-0 text-success-600" />
        设置会自动保存，无需手动确认
      </p>
    </div>
  );
};

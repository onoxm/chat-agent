import { NEW_FORMAT_PREFIX } from "@common";
import {
  CheckIcon,
  EyeClosedIcon,
  EyeIcon,
  TrashIcon,
} from "@phosphor-icons/react";
import type { ModelInfo } from "@types";
import { chainClassNames, toast, Tooltip } from "ono-react-element";
import { useEffect, useRef, useState } from "react";
import { getModelBadge, getModelProvider } from "./modelDisplay";

interface ModelCardProps {
  label: string;
  url: string;
  apiKey: string;
  password: string;
  isDefault: boolean;
  updateModel: (modelInfo: Partial<ModelInfo>) => void;
  onSetDefault: () => void;
  deleteModel: () => void;
}

const fieldInputClass =
  "w-full h-8.5 px-2.5 rounded-[9px] border border-line-200 bg-surface-base text-[12.5px] text-ink-900 outline-none transition placeholder:text-ink-400 focus:border-brand-500/65 focus:shadow-[0_0_0_3px_var(--color-brand-softer)]";

// 加解密的成本主要在 scrypt，按「口令 + 密文」缓存明文，避免切换页面重复派生
const plainCache = new Map<string, Promise<string>>();

const cacheKey = (password: string, cipher: string) =>
  `${password}\u0000${cipher}`;

const decryptCached = (password: string, cipher: string) => {
  const key = cacheKey(password, cipher);
  const cached = plainCache.get(key);

  if (cached) return cached;

  const pending = window.api.decryptStr(password, cipher);
  plainCache.set(key, pending);
  pending.catch(() => plainCache.delete(key));

  return pending;
};

export const ModelCard = ({
  label,
  url,
  apiKey,
  password,
  isDefault,
  updateModel,
  onSetDefault,
  deleteModel,
}: ModelCardProps) => {
  const [showApiKey, setShowApiKey] = useState(false);
  const [innerApiKey, setInnerApiKey] = useState("");
  // 已落库的明文，用于失焦时判断是否需要重新加密
  const savedPlainRef = useRef("");

  useEffect(() => {
    if (!apiKey) return;

    let cancelled = false;

    decryptCached(password, apiKey)
      .then((plain) => {
        if (cancelled) return;

        setInnerApiKey(plain);
        savedPlainRef.current = plain;

        // 旧版 safeStorage 密文无法用新方案解密：清空存储并提示重填
        if (!apiKey.startsWith(NEW_FORMAT_PREFIX)) {
          toast.warning("旧版 ApiKey 已失效，请重新填写");
          setInnerApiKey("");
          savedPlainRef.current = "";
          updateModel({ apiKey: "" });
        }
      })
      .catch(() => {
        if (cancelled) return;

        console.error("ApiKey 解密失败");
        toast.warning("ApiKey 解密失败，请重新填写");
      });

    return () => {
      cancelled = true;
    };
  }, [apiKey, password]);

  // 失焦时才加密，避免每次按键都触发一次 IPC + scrypt
  const commitApiKey = async () => {
    const next = innerApiKey.trim();

    if (next === savedPlainRef.current) return;

    if (!next) {
      savedPlainRef.current = "";
      updateModel({ apiKey: "" });
      return;
    }

    const encrypted = await window.api.encryptStr(password, next);
    plainCache.set(cacheKey(password, encrypted), Promise.resolve(next));
    savedPlainRef.current = next;
    updateModel({ apiKey: encrypted });
  };

  return (
    <article className="rounded-[13px] border border-line-200 bg-surface-base p-3.5 shadow-[0_1px_2px_rgba(23,26,33,0.04)] transition-colors hover:border-line-300">
      <div className="flex items-center gap-2.5">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-[9px] border border-line-200 bg-surface-subtle text-[10px] font-600 tracking-[0.02em] text-ink-500">
          {getModelBadge(label)}
        </span>

        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="truncate text-[12.5px] font-600 text-ink-900">
            {label || "未命名模型"}
          </span>
          <span className="truncate text-[10.5px] text-ink-400">
            {getModelProvider({ label, url, apiKey })}
          </span>
        </div>

        <button
          type="button"
          disabled={isDefault || !label}
          className={chainClassNames(
            "flex h-7 shrink-0 items-center gap-1 rounded-[7px] px-2 text-[10.5px] font-500 transition-colors",
            isDefault
              ? "bg-brand-soft text-brand-700"
              : "border border-line-200 text-ink-500 hover:border-brand-500/50 hover:text-brand-700 disabled:cursor-not-allowed disabled:opacity-50",
          )}
          onClick={onSetDefault}
        >
          {isDefault ? (
            <>
              <CheckIcon size={12} />
              默认
            </>
          ) : (
            "设为默认"
          )}
        </button>

        <Tooltip content="删除模型">
          <button
            type="button"
            className="flex size-7 shrink-0 items-center justify-center rounded-[7px] text-ink-400 transition-colors hover:bg-danger-600/10 hover:text-danger-600"
            onClick={deleteModel}
          >
            <TrashIcon size={15} />
          </button>
        </Tooltip>
      </div>

      <div className="mt-3.5 flex flex-col gap-2.5">
        <label className="flex flex-col gap-1.5">
          <span className="text-[11px] font-500 text-ink-500">模型名称</span>
          <input
            className={fieldInputClass}
            value={label}
            placeholder="例如 deepseek-r1"
            spellCheck={false}
            onChange={(event) => updateModel({ label: event.target.value })}
          />
          <span className="text-[10px] leading-[1.5] text-ink-400">
            需与服务商要求的模型名一致，例如 deepseek-r1
          </span>
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="text-[11px] font-500 text-ink-500">服务地址</span>
          <input
            className={fieldInputClass}
            value={url}
            placeholder="http://127.0.0.1:11434 或 https://api.openai.com/v1"
            spellCheck={false}
            onChange={(event) => updateModel({ url: event.target.value })}
          />
          <span className="text-[10px] leading-[1.5] text-ink-400">
            留空时连接本机 Ollama，填写后按 OpenAI 兼容接口请求
          </span>
        </label>

        <div className="flex flex-col gap-1.5">
          <span className="text-[11px] font-500 text-ink-500">API Key</span>

          <div className="relative">
            <input
              type={showApiKey ? "text" : "password"}
              className={chainClassNames(fieldInputClass, "pr-9")}
              value={innerApiKey}
              placeholder="留空则使用本地 Ollama"
              spellCheck={false}
              onChange={(event) => setInnerApiKey(event.target.value)}
              onBlur={commitApiKey}
            />

            <button
              type="button"
              title={showApiKey ? "隐藏 API Key" : "显示 API Key"}
              aria-label={showApiKey ? "隐藏 API Key" : "显示 API Key"}
              className="absolute right-1 top-1/2 flex size-7 -translate-y-1/2 items-center justify-center rounded-[7px] text-ink-400 transition-colors hover:bg-surface-subtle hover:text-ink-700"
              onClick={() => setShowApiKey((value) => !value)}
            >
              {showApiKey ? <EyeIcon size={15} /> : <EyeClosedIcon size={15} />}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
};

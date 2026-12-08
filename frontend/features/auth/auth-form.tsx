"use client";
/* eslint-disable @next/next/no-img-element */
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { Brand } from "@/components/site/brand";
import { LanguageSwitch } from "@/components/site/language-switch";
import { useI18n } from "@/i18n/provider";
import { api, ApiError, type User } from "@/lib/api";
import { adoptDraft } from "@/lib/draft";
export function AuthForm({ mode }: { mode: "login" | "register" | "forgot" }) {
  const { t } = useI18n(); const a = t.auth;
  const schema = z.object({
    name: mode === "register" ? z.string().trim().min(1, "errName") : z.string().optional(),
    email: z.email("errEmail"),
    password: mode === "forgot" ? z.string().optional() : z.string().min(8, "errPassword").max(128, "errPassword"),
  });
  const { register, handleSubmit, reset, formState: { errors } } = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema) });
  const router = useRouter();
  const [notice, setNotice] = useState<"unavailable" | "forgotSent" | null>(null);
  const [failure, setFailure] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(v: z.infer<typeof schema>) {
    setBusy(true); setFailure(""); setNotice(null);
    try {
      if (mode === "forgot") { await api("/auth/forgot-password", { json: { email: v.email } }); setNotice("forgotSent"); reset(); return; }
      const user = await api<User>(`/auth/${mode}`, { json: mode === "register" ? { name: v.name, email: v.email, password: v.password } : { email: v.email, password: v.password } });
      await adoptDraft(user).catch(() => {});
      const next = new URLSearchParams(location.search).get("next");
      router.push(next && /^\/(?![\/\\])/.test(next) ? next : "/dashboard"); router.refresh();
    } catch (e) {
      const code = e instanceof ApiError ? e.status : -1;
      if (code === 503 || code === 0) setNotice("unavailable");
      else setFailure(code === 401 ? a.errCredentials : code === 409 ? a.errExists : code === 429 ? a.errRate : code === 422 ? a.errEmail : a.errGeneric);
    } finally { setBusy(false); }
  }
  const err = (m?: string) => (m ? a[m as "errName"] : undefined);
  const title = { login: a.loginTitle, register: a.registerTitle, forgot: a.forgotTitle }[mode];
  return <div className="grid min-h-dvh lg:grid-cols-2">
    <div className="relative hidden lg:block"><img src="/samples/silk-wine.jpg" alt="" className="absolute inset-0 size-full object-cover" /><div className="absolute inset-6 border border-gold/60" /></div>
    <main className="flex flex-col p-6 sm:p-10"><div className="flex justify-between"><Brand /><LanguageSwitch /></div>
      <div className="m-auto w-full max-w-sm py-12"><h1 className="h2 mb-8">{title}</h1>
        <form noValidate className="space-y-4" onSubmit={handleSubmit(submit)}>
          {mode === "register" && <Field label={a.name} error={err(errors.name?.message)}><Input autoComplete="name" aria-invalid={!!errors.name} {...register("name")} /></Field>}
          <Field label={a.email} error={err(errors.email?.message)}><Input type="email" autoComplete="email" aria-invalid={!!errors.email} {...register("email")} /></Field>
          {mode !== "forgot" && <Field label={a.password} hint={mode === "register" ? a.passwordHint : undefined} error={err(errors.password?.message)}><Input type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} aria-invalid={!!errors.password} {...register("password")} /></Field>}
          {failure && <p role="alert" className="text-red-800">{failure}</p>}
          <Button type="submit" size="lg" className="w-full" disabled={busy}>{busy ? a.working : { login: a.login, register: a.register, forgot: a.send }[mode]}</Button>
        </form>
        {notice && <div role="status" className="mt-5 border-l-2 border-warning bg-white p-4"><p>{a[notice]}</p>{notice === "unavailable" && <Button asChild variant="link" className="mt-2"><Link href="/dashboard">{a.openDemo}</Link></Button>}</div>}
        <div className="mt-7 flex flex-col items-start gap-3">{mode === "login" && <><Button asChild variant="link"><Link href="/forgot-password">{a.forgot}</Link></Button><Button asChild variant="link"><Link href="/register">{a.toRegister}</Link></Button></>}{mode !== "login" && <Button asChild variant="link"><Link href="/login">{a.toLogin}</Link></Button>}</div>
      </div></main></div>;
}

"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import Link from "next/link";
import { Eye, EyeOff, Loader2, Mail } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, FieldGroup } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  signInAction,
  signInWithGoogleAction,
  sendMagicLinkAction,
  requestPasswordResetAction,
  signUpAction,
  type AuthActionState,
} from "@/lib/auth/actions";

function GoogleSubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button
      type="submit"
      variant="outline"
      className="h-10 w-full gap-2.5 bg-background font-medium"
      disabled={pending}
    >
      {pending ? (
        <Loader2 className="size-4 animate-spin" aria-hidden="true" />
      ) : (
        <svg className="size-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
          <path
            d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            fill="#4285F4"
          />
          <path
            d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            fill="#34A853"
          />
          <path
            d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
            fill="#FBBC05"
          />
          <path
            d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
            fill="#EA4335"
          />
        </svg>
      )}
      {pending ? "Conectando ao Google..." : "Continuar com Google"}
    </Button>
  );
}

const initialState: AuthActionState = {};

export function LoginForm({
  next,
  oauthError,
  initialTab = "signin",
}: {
  next: string;
  oauthError?: string;
  initialTab?: "signin" | "signup";
}) {
  const [tab, setTab] = useState<"signin" | "signup">(initialTab);
  const [signInState, signIn, signInPending] = useActionState(signInAction, initialState);
  const [signUpState, signUp, signUpPending] = useActionState(signUpAction, initialState);
  const [magicState, magicLink, magicPending] = useActionState(sendMagicLinkAction, initialState);
  const [resetState, resetPassword, resetPending] = useActionState(requestPasswordResetAction, initialState);
  const [forgot, setForgot] = useState(false);

  // Campos controlados para NUNCA limpar os dados digitados se houver erro no login/cadastro.
  const [signInEmail, setSignInEmail] = useState("");
  const [signInPassword, setSignInPassword] = useState("");
  const [showSignInPassword, setShowSignInPassword] = useState(false);

  const [signUpBrand, setSignUpBrand] = useState("");
  const [signUpEmail, setSignUpEmail] = useState("");
  const [signUpPassword, setSignUpPassword] = useState("");
  const [signUpConfirm, setSignUpConfirm] = useState("");
  const [showSignUpPassword, setShowSignUpPassword] = useState(false);
  const [showSignUpConfirm, setShowSignUpConfirm] = useState(false);

  const state = tab === "signin" ? signInState : signUpState;
  const pending = signInPending || signUpPending;

  return (
    <div className="w-full space-y-6">
      {(oauthError || state.error || state.notice) && (
        <Alert variant={state.error || oauthError ? "destructive" : "success"}>
          <AlertDescription>{state.error ?? oauthError ?? state.notice}</AlertDescription>
        </Alert>
      )}

      <form action={signInWithGoogleAction}>
        <input type="hidden" name="next" value={next} />
        <GoogleSubmitButton />
      </form>

      <div className="relative">
        <div className="absolute inset-0 flex items-center" aria-hidden="true">
          <span className="w-full border-t border-border" />
        </div>
        <div className="relative flex justify-center text-[11px] uppercase tracking-wider">
          <span className="bg-background px-2.5 text-muted-foreground">ou continue com e-mail</span>
        </div>
      </div>

      <Tabs value={tab} onValueChange={(value) => setTab(value as "signin" | "signup")}>
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="signin">Entrar</TabsTrigger>
          <TabsTrigger value="signup">Criar conta</TabsTrigger>
        </TabsList>

        <TabsContent value="signin">
          <form action={signIn} className="space-y-4 pt-4">
            <input type="hidden" name="next" value={next} />
            <FieldGroup>
              <Field htmlFor="signin-email" label="E-mail">
                <Input
                  id="signin-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={signInEmail}
                  onChange={(e) => setSignInEmail(e.target.value)}
                  placeholder="voce@empresa.com"
                  aria-describedby="signin-email-hint"
                />
              </Field>
              <Field htmlFor="signin-password" label="Senha">
                <div className="relative">
                  <Input
                    id="signin-password"
                    name="password"
                    type={showSignInPassword ? "text" : "password"}
                    autoComplete="current-password"
                    required
                    minLength={8}
                    value={signInPassword}
                    onChange={(e) => setSignInPassword(e.target.value)}
                    placeholder="••••••••"
                    className="pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowSignInPassword((v) => !v)}
                    aria-label={showSignInPassword ? "Ocultar senha" : "Mostrar senha"}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    {showSignInPassword ? (
                      <EyeOff className="size-4" aria-hidden="true" />
                    ) : (
                      <Eye className="size-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </Field>
            </FieldGroup>
            <p id="signin-email-hint" className="text-xs text-muted-foreground">
              Sem senha? Use o link mágico abaixo — leva menos de 10 segundos.
            </p>
            <button
              type="button"
              onClick={() => setForgot((value) => !value)}
              className="text-xs text-muted-foreground underline underline-offset-4 hover:text-foreground"
            >
              Esqueci minha senha
            </button>
            <Button type="submit" className="w-full" disabled={pending}>
              {pending ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : null}
              Entrar
            </Button>
          </form>

          {forgot ? (
            <form action={resetPassword} className="mt-4 space-y-2 rounded-md border border-border p-3">
              <p className="text-xs font-medium">Redefinir senha</p>
              <p className="text-xs text-muted-foreground">
                Informe o e-mail da conta. Enviamos um link para você criar uma senha nova.
              </p>
              <Input
                name="email"
                type="email"
                required
                defaultValue={signInEmail}
                placeholder="voce@empresa.com"
                aria-label="E-mail para redefinir a senha"
              />
              <Button type="submit" variant="outline" className="w-full" disabled={resetPending}>
                {resetPending ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : null}
                Enviar link de redefinição
              </Button>
              {resetState.error ? <p className="text-xs text-destructive">{resetState.error}</p> : null}
              {resetState.notice ? (
                <p className="text-xs text-muted-foreground">{resetState.notice}</p>
              ) : null}
            </form>
          ) : null}
        </TabsContent>

        <TabsContent value="signup">
          <form action={signUp} className="space-y-4 pt-4">
            <FieldGroup>
              <Field
                htmlFor="signup-brand"
                label="Nome da marca"
                hint="Usamos para criar seu espaço. Pode mudar depois."
              >
                <Input
                  id="signup-brand"
                  name="brandName"
                  autoComplete="organization"
                  value={signUpBrand}
                  onChange={(e) => setSignUpBrand(e.target.value)}
                  placeholder="Minha marca"
                />
              </Field>
              <Field htmlFor="signup-email" label="E-mail">
                <Input
                  id="signup-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={signUpEmail}
                  onChange={(e) => setSignUpEmail(e.target.value)}
                  placeholder="voce@empresa.com"
                />
              </Field>
              <Field htmlFor="signup-password" label="Senha" hint="Mínimo de 8 caracteres.">
                <div className="relative">
                  <Input
                    id="signup-password"
                    name="password"
                    type={showSignUpPassword ? "text" : "password"}
                    autoComplete="new-password"
                    required
                    minLength={8}
                    value={signUpPassword}
                    onChange={(e) => setSignUpPassword(e.target.value)}
                    placeholder="••••••••"
                    className="pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowSignUpPassword((v) => !v)}
                    aria-label={showSignUpPassword ? "Ocultar senha" : "Mostrar senha"}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    {showSignUpPassword ? (
                      <EyeOff className="size-4" aria-hidden="true" />
                    ) : (
                      <Eye className="size-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </Field>
              <Field
                htmlFor="signup-password-confirm"
                label="Repita a senha"
                hint="Para evitar erro de digitação."
              >
                <div className="relative">
                  <Input
                    id="signup-password-confirm"
                    name="confirmPassword"
                    type={showSignUpConfirm ? "text" : "password"}
                    autoComplete="new-password"
                    required
                    minLength={8}
                    value={signUpConfirm}
                    onChange={(e) => setSignUpConfirm(e.target.value)}
                    placeholder="••••••••"
                    className="pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowSignUpConfirm((v) => !v)}
                    aria-label={showSignUpConfirm ? "Ocultar senha" : "Mostrar senha"}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    {showSignUpConfirm ? (
                      <EyeOff className="size-4" aria-hidden="true" />
                    ) : (
                      <Eye className="size-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </Field>
            </FieldGroup>
            <Button type="submit" className="w-full" disabled={pending}>
              {pending ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : null}
              Criar conta gratuita
            </Button>
            <p className="text-xs text-muted-foreground">
              Ao criar a conta você aceita os{" "}
              <Link href="/termos" className="underline underline-offset-4">
                termos
              </Link>{" "}
              e a{" "}
              <Link href="/privacidade" className="underline underline-offset-4">
                política de privacidade
              </Link>
              . Não usamos seus dados para treinar modelos.
            </p>
          </form>
        </TabsContent>
      </Tabs>

      {tab === "signin" ? (
        <form action={magicLink} className="space-y-2 border-t border-border pt-4">
          <p className="text-xs font-medium">Prefere entrar sem senha?</p>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Input
              name="email"
              type="email"
              required
              defaultValue={signInEmail}
              placeholder="voce@empresa.com"
              aria-label="E-mail para receber o link de acesso"
            />
            <Button type="submit" variant="outline" className="shrink-0" disabled={magicPending}>
              {magicPending ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <Mail className="size-4" aria-hidden="true" />}
              Enviar link
            </Button>
          </div>
          {magicState.error ? <p className="text-xs text-destructive">{magicState.error}</p> : null}
          {magicState.notice ? <p className="text-xs text-muted-foreground">{magicState.notice}</p> : null}
        </form>
      ) : null}
    </div>
  );
}

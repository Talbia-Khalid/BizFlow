
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
    Store,
    LockKeyhole,
    Mail,
    ArrowRight,
    Eye,
    EyeOff
} from "lucide-react";
import { apiRequest } from "@/services/api";
import styles from "./login.module.css";

export default function LoginPage() {
    const router = useRouter();

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [showPassword, setShowPassword] = useState(false);

    const handleLogin = async (e) => {
        e.preventDefault();
        setError("");
        setLoading(true);

        try {
            const data = await apiRequest("/auth/login", {
                method: "POST",
                body: JSON.stringify({ email, password }),
            });

            if (data.user.role !== "business_owner") {
                throw new Error(
                    "This login is for business owner accounts only."
                );
            }

            localStorage.setItem("token", data.token);
            localStorage.setItem("user", JSON.stringify(data.user));

            router.push("/dashboard");
        } catch (err) {
            setError(err.message || "Unable to log in.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <main className={styles.page}>
            <div className={styles.backgroundShape} />

            <section className={styles.loginCard}>
                <div className={styles.brand}>
                    <div className={styles.brandIcon}>
                        <Store size={25} />
                    </div>
                    <span>BizFlow</span>
                </div>

                <div className={styles.heading}>
                    <span className={styles.eyebrow}>
                        BUSINESS WORKSPACE
                    </span>
                    <h1>Welcome back.</h1>
                    <p>
                        Sign in to manage your business and
                        keep everything flowing.
                    </p>
                </div>

                <form onSubmit={handleLogin}>
                    <label htmlFor="email">Email address</label>
                    <div className={styles.inputWrapper}>
                        <Mail size={19} />
                        <input
                            id="email"
                            type="email"
                            placeholder="you@example.com"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                        />
                    </div>

                    <label htmlFor="password">Password</label>
                    <div className={styles.inputWrapper}>
                        <LockKeyhole size={19} />

                        <input
                            id="password"
                            type={showPassword ? "text" : "password"}
                            placeholder="Enter your password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                        />

                        <button
                            type="button"
                            className={styles.passwordToggle}
                            onClick={() => setShowPassword(!showPassword)}
                            aria-label={
                                showPassword ? "Hide password" : "Show password"
                            }
                        >
                            {showPassword ? (
                                <EyeOff size={19} />
                            ) : (
                                <Eye size={19} />
                            )}
                        </button>
                    </div>

                    {error && (
                        <p className={styles.error}>{error}</p>
                    )}

                    <button
                        type="submit"
                        disabled={loading}
                        className={styles.submitButton}
                    >
                        {loading ? "Signing in..." : "Sign in"}
                        {!loading && <ArrowRight size={18} />}
                    </button>
                </form>

                <p className={styles.footer}>
                    Your business. Your workspace. All in one place.
                </p>
            </section>
        </main>
    );
}

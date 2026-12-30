import { useState } from "react";

export function authHeader() {
  const token = sessionStorage.getItem("token");
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export default function Login() {
  const [logged, setLogged] = useState(!!sessionStorage.getItem("token"));

  async function toggle() {
    if (logged) {
      sessionStorage.removeItem("token");
      return setLogged(false);
    }
    const username = window.prompt("Username");
    if (!username) return;
    const password = window.prompt("Password");
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });
    if (!res.ok) return window.alert("Login failed");
    sessionStorage.setItem("token", (await res.json()).token);
    setLogged(true);
  }

  return <button className="btn plain" onClick={toggle}>{logged ? "Logout" : "Login"}</button>;
}
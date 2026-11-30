"use client";
import { useState } from "react";

export default function LoginPage() {
  const [idNumber, setIdNumber] = useState("");
  const [waitingNumber, setWaitingNumber] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      // Implement actual login logic here
      setWaitingNumber("A-124");
    } catch (error) {
      console.error(error);
    }
  };

  if (waitingNumber) {
    return (
      <div className="container mx-auto p-4 text-center" dir="rtl">
        <h2 className="text-2xl font-bold mb-4">رقم الانتظار الخاص بك</h2>
        <div className="text-4xl font-bold text-green-600">{waitingNumber}</div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-4" dir="rtl">
      <h2 className="text-2xl font-bold mb-4">تسجيل الدخول</h2>
      <form onSubmit={handleLogin} className="space-y-4">
        <div className="flex flex-col">
          <input
            type="text"
            placeholder="رقم الهوية"
            className="border p-2 rounded text-gray-800"
            value={idNumber}
            onChange={(e) => setIdNumber(e.target.value)}
            required
          />
        </div>
        <button
          type="submit"
          className="bg-blue-500 hover:bg-blue-600 text-white px-6 py-2 rounded font-bold transition-colors"
        >
          دخول
        </button>
      </form>
    </div>
  );
}

import  LoginForm  from "@/components/login-form";

export default function Home() {
  return (
    <div className="flex flex-col gap-5 min-h-svh w-full items-center  justify-center p-6 md:p-10">
      <img src="/logo.png" width={200} alt="" />
      <div className="w-full max-w-sm">
        <LoginForm />
      </div>
    </div>
  );
}



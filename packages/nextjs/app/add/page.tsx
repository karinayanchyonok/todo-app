"use client";

import { useState } from "react";
import Link from "next/link";
import type { NextPage } from "next";
import { useAccount } from "wagmi";
import { useScaffoldWriteContract } from "~~/hooks/scaffold-eth";

type Status = { type: "idle" | "pending" | "success" | "error"; message: string };

const AddTask: NextPage = () => {
  const { address: connectedAddress } = useAccount();
  const [text, setText] = useState("");
  const [priority, setPriority] = useState(2);
  const [status, setStatus] = useState<Status>({ type: "idle", message: "" });

  const { writeContractAsync, isPending } = useScaffoldWriteContract({ contractName: "TodoList" });

  const handleAdd = async () => {
    if (!text.trim()) {
      setStatus({ type: "error", message: "Введите текст задачи." });
      return;
    }
    try {
      setStatus({ type: "pending", message: "Подтвердите транзакцию в MetaMask..." });
      await writeContractAsync({ functionName: "addTask", args: [text.trim(), priority] });
      setStatus({ type: "success", message: "Задача добавлена в блокчейн." });
      setText("");
    } catch (e: any) {
      setStatus({ type: "error", message: e?.shortMessage || "Транзакция отклонена или завершилась ошибкой." });
    }
  };

  return (
    <div className="flex items-center flex-col grow pt-10">
      <div className="px-5 w-full max-w-xl">
        <h1 className="text-center mb-6">
          <span className="block text-4xl font-bold">Новая задача</span>
        </h1>

        {!connectedAddress ? (
          <p className="text-center opacity-70">Подключите MetaMask кнопкой «Connect» справа сверху.</p>
        ) : (
          <div className="flex flex-col gap-4">
            <label className="form-control w-full">
              <span className="label-text mb-1">Что нужно сделать</span>
              <input
                type="text"
                className="input input-bordered w-full"
                placeholder="Например: сдать итоговый проект"
                maxLength={200}
                value={text}
                onChange={e => setText(e.target.value)}
              />
            </label>

            <label className="form-control w-full">
              <span className="label-text mb-1">Приоритет</span>
              <select
                className="select select-bordered w-full"
                value={priority}
                onChange={e => setPriority(Number(e.target.value))}
              >
                <option value={1}>Низкий</option>
                <option value={2}>Средний</option>
                <option value={3}>Высокий</option>
              </select>
            </label>

            <button className="btn btn-primary" onClick={handleAdd} disabled={isPending}>
              {isPending ? <span className="loading loading-spinner loading-sm" /> : "Добавить задачу"}
            </button>

            {status.type !== "idle" && (
              <div
                className={`alert ${
                  status.type === "success" ? "alert-success" : status.type === "error" ? "alert-error" : "alert-info"
                }`}
              >
                {status.type === "pending" && <span className="loading loading-spinner loading-sm" />}
                <span>{status.message}</span>
              </div>
            )}

            <Link href="/" className="link text-center">
              Перейти к списку задач
            </Link>
          </div>
        )}
      </div>
    </div>
  );
};

export default AddTask;

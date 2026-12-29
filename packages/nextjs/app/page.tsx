"use client";

import { useState } from "react";
import Link from "next/link";
import { Address } from "@scaffold-ui/components";
import type { NextPage } from "next";
import { useAccount } from "wagmi";
import { useScaffoldReadContract, useScaffoldWriteContract, useTargetNetwork } from "~~/hooks/scaffold-eth";

const PRIORITY_LABELS: Record<number, { label: string; badge: string }> = {
  1: { label: "Низкий", badge: "badge-ghost" },
  2: { label: "Средний", badge: "badge-warning" },
  3: { label: "Высокий", badge: "badge-error" },
};

type Status = { type: "idle" | "pending" | "success" | "error"; message: string };

const Home: NextPage = () => {
  const { address: connectedAddress } = useAccount();
  const { targetNetwork } = useTargetNetwork();
  const [status, setStatus] = useState<Status>({ type: "idle", message: "" });
  const [pendingId, setPendingId] = useState<bigint | null>(null);
  const [onlyActive, setOnlyActive] = useState(false);
  const [priorityFilter, setPriorityFilter] = useState(0);

  // ЧТЕНИЕ: задачи подключённого кошелька
  const { data: tasks, isLoading } = useScaffoldReadContract({
    contractName: "TodoList",
    functionName: "getTasksOf",
    args: [connectedAddress],
    watch: true,
  });

  // ЗАПИСЬ: выполнить, вернуть, удалить
  const { writeContractAsync } = useScaffoldWriteContract({ contractName: "TodoList" });

  const runAction = async (id: bigint, action: () => Promise<unknown>, successMessage: string) => {
    try {
      setPendingId(id);
      setStatus({ type: "pending", message: "Подтвердите транзакцию в MetaMask..." });
      await action();
      setStatus({ type: "success", message: successMessage });
    } catch (e: any) {
      setStatus({ type: "error", message: e?.shortMessage || "Транзакция отклонена или завершилась ошибкой." });
    } finally {
      setPendingId(null);
    }
  };

  const handleComplete = (id: bigint) =>
    runAction(id, () => writeContractAsync({ functionName: "completeTask", args: [id] }), "Задача выполнена.");

  const handleReopen = (id: bigint) =>
    runAction(id, () => writeContractAsync({ functionName: "reopenTask", args: [id] }), "Задача возвращена в работу.");

  const handleDelete = (id: bigint) =>
    runAction(id, () => writeContractAsync({ functionName: "deleteTask", args: [id] }), "Задача удалена.");

  const doneCount = tasks?.filter(t => t.completed).length ?? 0;
  const visibleTasks = tasks?.filter(
    t => (!onlyActive || !t.completed) && (priorityFilter === 0 || Number(t.priority) === priorityFilter),
  );

  return (
    <div className="flex items-center flex-col grow pt-10">
      <div className="px-5 w-full max-w-2xl">
        <h1 className="text-center mb-6">
          <span className="block text-2xl mb-2">Блокчейн</span>
          <span className="block text-4xl font-bold">TODO-лист</span>
        </h1>

        <div className="flex justify-center items-center space-x-2 flex-col mb-6">
          <p className="my-2 font-medium">Подключённый адрес:</p>
          {connectedAddress ? (
            <Address address={connectedAddress} chain={targetNetwork} />
          ) : (
            <p className="text-sm opacity-70">Подключите MetaMask кнопкой «Connect» справа сверху.</p>
          )}
        </div>

        {connectedAddress && (
          <>
            <div className="flex justify-between items-center mb-2">
              <p className="m-0">
                Выполнено: <b>{doneCount}</b> из <b>{tasks?.length ?? 0}</b>
              </p>
              <Link href="/add" className="btn btn-primary btn-sm">
                Добавить задачу
              </Link>
            </div>

            <label className="label cursor-pointer justify-start gap-2 mb-2">
              <input
                type="checkbox"
                className="checkbox checkbox-sm"
                checked={onlyActive}
                onChange={e => setOnlyActive(e.target.checked)}
              />
              <span className="label-text">Только невыполненные</span>
              <select
                className="select select-bordered select-sm mb-2"
                value={priorityFilter}
                onChange={e => setPriorityFilter(Number(e.target.value))}
              >
                <option value={0}>Все приоритеты</option>
                <option value={3}>Высокий</option>
                <option value={2}>Средний</option>
                <option value={1}>Низкий</option>
              </select>
            </label>

            {status.type !== "idle" && (
              <div
                className={`alert mb-4 ${
                  status.type === "success" ? "alert-success" : status.type === "error" ? "alert-error" : "alert-info"
                }`}
              >
                {status.type === "pending" && <span className="loading loading-spinner loading-sm" />}
                <span>{status.message}</span>
              </div>
            )}

            {isLoading && <p className="text-center">Загрузка...</p>}

            {!isLoading && tasks?.length === 0 && (
              <p className="text-center opacity-70">Задач пока нет. Добавьте первую.</p>
            )}

            {!isLoading && tasks && tasks.length > 0 && visibleTasks?.length === 0 && (
              <p className="text-center opacity-70">Все задачи выполнены.</p>
            )}

            <ul className="flex flex-col gap-3 pb-10">
              {visibleTasks?.map(task => {
                const p = PRIORITY_LABELS[Number(task.priority)];
                const busy = pendingId === task.id;
                return (
                  <li
                    key={task.id.toString()}
                    className="flex items-center justify-between gap-3 p-4 rounded-lg bg-base-100 border border-base-300"
                  >
                    <div className="min-w-0">
                      <p className={`m-0 font-medium break-words ${task.completed ? "line-through opacity-60" : ""}`}>
                        {task.text}
                      </p>
                      <div className="flex items-center gap-2 mt-1 text-xs opacity-70">
                        <span className={`badge badge-sm ${p.badge}`}>{p.label}</span>
                        <span>{new Date(Number(task.createdAt) * 1000).toLocaleString("ru-RU")}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {busy && <span className="loading loading-spinner loading-xs" />}
                      {task.completed ? (
                        <button
                          className="btn btn-sm btn-outline"
                          onClick={() => handleReopen(task.id)}
                          disabled={pendingId !== null}
                        >
                          Вернуть
                        </button>
                      ) : (
                        <button
                          className="btn btn-sm btn-success btn-outline"
                          onClick={() => handleComplete(task.id)}
                          disabled={pendingId !== null}
                        >
                          Выполнено
                        </button>
                      )}
                      <button
                        className="btn btn-sm btn-error btn-outline"
                        onClick={() => handleDelete(task.id)}
                        disabled={pendingId !== null}
                      >
                        Удалить
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </div>
    </div>
  );
};

export default Home;

import { expect } from "chai";
import { network } from "hardhat";

describe("TodoList", function () {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let ethers: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let todoList: any;

  before(async () => {
    ({ ethers } = await network.connect());
  });

  beforeEach(async () => {
    todoList = await ethers.deployContract("TodoList");
  });

  // ---------- Write-функции ----------

  it("Должен добавить задачу и отметить её выполненной", async () => {
    const [user] = await ethers.getSigners();

    await todoList.addTask("Сдать итоговый проект", 3);

    let tasks = await todoList.getTasksOf(user.address);
    expect(tasks.length).to.equal(1);
    expect(tasks[0].text).to.equal("Сдать итоговый проект");
    expect(tasks[0].priority).to.equal(3n);
    expect(tasks[0].completed).to.equal(false);

    await todoList.completeTask(0);

    tasks = await todoList.getTasksOf(user.address);
    expect(tasks[0].completed).to.equal(true);
    expect(await todoList.getTasksCount()).to.equal(1n);
  });

  it("Должен вернуть выполненную задачу в невыполненные", async () => {
    const [user] = await ethers.getSigners();

    await todoList.addTask("Помыть посуду", 1);
    await todoList.completeTask(0);
    await todoList.reopenTask(0);

    const tasks = await todoList.getTasksOf(user.address);
    expect(tasks[0].completed).to.equal(false);
  });

  it("Должен удалить задачу и скрыть её из списка", async () => {
    const [user] = await ethers.getSigners();

    await todoList.addTask("Первая", 1);
    await todoList.addTask("Вторая", 2);
    await todoList.deleteTask(0);

    const tasks = await todoList.getTasksOf(user.address);
    expect(tasks.length).to.equal(1);
    expect(tasks[0].text).to.equal("Вторая");
    // id остаются прежними, общий счётчик не уменьшается
    expect(tasks[0].id).to.equal(1n);
    expect(await todoList.getTasksCount()).to.equal(2n);
  });

  // ---------- События ----------

  it("Должен сгенерировать событие TaskAdded при добавлении задачи", async () => {
    const [user] = await ethers.getSigners();

    await expect(todoList.addTask("Выучить Solidity", 2))
      .to.emit(todoList, "TaskAdded")
      .withArgs(0, user.address, "Выучить Solidity", 2);
  });

  it("Должен сгенерировать события TaskReopened и TaskDeleted", async () => {
    const [user] = await ethers.getSigners();

    await todoList.addTask("Тест событий", 1);
    await todoList.completeTask(0);

    await expect(todoList.reopenTask(0)).to.emit(todoList, "TaskReopened").withArgs(0, user.address);
    await expect(todoList.deleteTask(0)).to.emit(todoList, "TaskDeleted").withArgs(0, user.address);
  });

  // ---------- Проверки require / modifier ----------

  it("Должен отклонить пустой текст задачи", async () => {
    await expect(todoList.addTask("", 1)).to.be.revertedWith("Text cannot be empty");
  });

  it("Должен отклонить приоритет вне диапазона 1-3", async () => {
    await expect(todoList.addTask("Задача", 5)).to.be.revertedWith("Priority must be 1-3");
  });

  it("Не должен позволить отметить чужую задачу", async () => {
    const [, other] = await ethers.getSigners();

    await todoList.addTask("Моя задача", 1);

    await expect(todoList.connect(other).completeTask(0)).to.be.revertedWith("Not task owner");
  });

  it("Не должен позволить удалить чужую задачу", async () => {
    const [, other] = await ethers.getSigners();

    await todoList.addTask("Моя задача", 1);

    await expect(todoList.connect(other).deleteTask(0)).to.be.revertedWith("Not task owner");
  });

  it("Не должен позволить отметить задачу выполненной дважды", async () => {
    await todoList.addTask("Задача", 1);
    await todoList.completeTask(0);

    await expect(todoList.completeTask(0)).to.be.revertedWith("Task already completed");
  });

  it("Не должен позволить вернуть невыполненную задачу", async () => {
    await todoList.addTask("Задача", 1);

    await expect(todoList.reopenTask(0)).to.be.revertedWith("Task is not completed");
  });

  it("Не должен позволить работать с удалённой или несуществующей задачей", async () => {
    await todoList.addTask("Задача", 1);
    await todoList.deleteTask(0);

    await expect(todoList.completeTask(0)).to.be.revertedWith("Task was deleted");
    await expect(todoList.deleteTask(5)).to.be.revertedWith("Task does not exist");
  });
});

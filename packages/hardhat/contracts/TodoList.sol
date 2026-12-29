//SPDX-License-Identifier: MIT
pragma solidity >=0.8.0 <0.9.0;

/**
 * @title TodoList
 * @notice TODO-лист в блокчейне: задачи с приоритетом, отметкой о выполнении и удалением.
 */
contract TodoList {
    struct Task {
        uint256 id;
        address owner;
        string text;
        uint8 priority; // 1 - низкий, 2 - средний, 3 - высокий
        uint256 createdAt;
        bool completed;
        bool deleted;
    }

    Task[] private tasks;

    event TaskAdded(uint256 indexed id, address indexed owner, string text, uint8 priority);
    event TaskCompleted(uint256 indexed id, address indexed owner);
    event TaskReopened(uint256 indexed id, address indexed owner);
    event TaskDeleted(uint256 indexed id, address indexed owner);

    // Общая проверка для действий над существующей задачей: она есть, не удалена и принадлежит вызывающему.
    modifier onlyTaskOwner(uint256 _id) {
        require(_id < tasks.length, "Task does not exist");
        require(!tasks[_id].deleted, "Task was deleted");
        require(tasks[_id].owner == msg.sender, "Not task owner");
        _;
    }

    // ---------- Функции записи ----------

    function addTask(string calldata _text, uint8 _priority) external {
        require(bytes(_text).length > 0, "Text cannot be empty");
        require(bytes(_text).length <= 200, "Text is too long");
        require(_priority >= 1 && _priority <= 3, "Priority must be 1-3");

        uint256 id = tasks.length;
        tasks.push(
            Task({
                id: id,
                owner: msg.sender,
                text: _text,
                priority: _priority,
                createdAt: block.timestamp,
                completed: false,
                deleted: false
            })
        );

        emit TaskAdded(id, msg.sender, _text, _priority);
    }

    function completeTask(uint256 _id) external onlyTaskOwner(_id) {
        require(!tasks[_id].completed, "Task already completed");

        tasks[_id].completed = true;

        emit TaskCompleted(_id, msg.sender);
    }

    function reopenTask(uint256 _id) external onlyTaskOwner(_id) {
        require(tasks[_id].completed, "Task is not completed");

        tasks[_id].completed = false;

        emit TaskReopened(_id, msg.sender);
    }

    // Задача не стирается из массива (так id остаются стабильными), а помечается удалённой.
    function deleteTask(uint256 _id) external onlyTaskOwner(_id) {
        tasks[_id].deleted = true;

        emit TaskDeleted(_id, msg.sender);
    }

    // ---------- Функции чтения ----------

    // Возвращает неудалённые задачи пользователя.
    function getTasksOf(address _user) external view returns (Task[] memory) {
        uint256 count = 0;
        for (uint256 i = 0; i < tasks.length; i++) {
            if (tasks[i].owner == _user && !tasks[i].deleted) count++;
        }

        Task[] memory result = new Task[](count);
        uint256 j = 0;
        for (uint256 i = 0; i < tasks.length; i++) {
            if (tasks[i].owner == _user && !tasks[i].deleted) {
                result[j] = tasks[i];
                j++;
            }
        }
        return result;
    }

    // Всего создано задач, включая удалённые.
    function getTasksCount() external view returns (uint256) {
        return tasks.length;
    }
}

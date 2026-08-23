---
title: 编程语言——从智能指针到GC
date: '2025-05-01'
excerpt: >-
  unique ptr，独占所有权 shared ptr，共享所有权。每个shared ptr都持有对象的所有权，只有当所有的shared
  ptr都被销毁时，才会销毁对象。 weak ptr，不持有对象的所有权，只能通过shared ptr创建。类似shared
  ptr的wrapper,可以通过shared ptr计数器判断对象是否销毁。
category: base
tags:
  - language
authors:
  - Larry
toc: true
draft: true
featured: false
latex: false
---
unique_ptr，独占所有权
shared_ptr，共享所有权。每个shared_ptr都持有对象的所有权，只有当所有的shared_ptr都被销毁时，才会销毁对象。
weak_ptr，不持有对象的所有权，只能通过shared_ptr创建。类似shared_ptr的wrapper,可以通过shared_ptr计数器判断对象是否销毁。

类应该继承 enable_shared_from_this, 并通过return shared_from_this 获取对象的 shared_ptr。
```cpp
#include <memory>

class MyClass : public std::enable_shared_from_this<MyClass> {
public:
    std::shared_ptr<MyClass> get_shared() {
        return shared_from_this(); // 安全获取当前对象的 shared_ptr
    }
};
```

异步回调保活
```cpp
#include <functional>
#include <thread>

class AsyncWorker : public std::enable_shared_from_this<AsyncWorker> {
public:
    void start() {
        // 传递 shared_ptr 到 lambda，确保对象存活至任务完成
        std::thread([self = shared_from_this()]() {
            self->do_work();
        }).detach();
    }

    void do_work() {
        std::cout << "工作完成\n";
    }
};

int main() {
    auto worker = std::make_shared<AsyncWorker>();
    worker->start();
    std::this_thread::sleep_for(std::chrono::seconds(1));
}
```

weak_ptr 处理循环引用问题, 第三方持有父对象和子对象的shared_ptr, 同时需要设置父对象的child和子对象的parent(这种场景极少)

```cpp
class Parent {
public:
    std::shared_ptr<Child> child;
    ~Parent() { std::cout << "Parent 析构\n"; }
};

class Child {
public:
    std::weak_ptr<Parent> parent; // 改为 weak_ptr
    ~Child() { std::cout << "Child 析构\n"; }
};

void no_cycle() {
    auto p = std::make_shared<Parent>();
    auto c = std::make_shared<Child>();
    p->child = c;
    c->parent = p; // weak_ptr 不增加计数
} // p 和 c 的引用计数归零，内存释放

int main() {
    no_cycle();
    std::cout << "成功析构对象\n";
}
```

# 类型定义开源协议

本项目的所有类型定义文件（以 `.d.ts` 结尾的文件）采用 MIT 开源协议发布，允许在任何项目中自由使用。

## 包含的类型定义文件

- `dist/*.d.ts` - 编译后的主类型定义文件
- `dist/types/*.d.ts` - 详细的类型定义文件
- `src/types/*.d.ts` - 源码中的类型定义文件

## 使用方法

安装包后，TypeScript 会自动识别类型定义：

```typescript
import { SunPanelElement, MicroAppAPI, SpContext } from '@sun-panel/micro-app';

// 现在你可以使用完整的类型定义
class MyCustomElement extends SunPanelElement {
  protected override render(): TemplateResult {
    return html`<div>Hello World</div>`;
  }
}
```

## 协议声明

MIT License

Copyright (c) 2024 Sun Panel Team

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
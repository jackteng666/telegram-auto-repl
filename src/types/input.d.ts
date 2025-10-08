/**
 * input 模块类型声明
 */
declare module 'input' {
  export function text(prompt: string): Promise<string>;
  export default { text };
}

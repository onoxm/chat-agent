import type {
  AnyIpcAction,
  IpcActions,
  IpcInvokeActionOf,
  IpcInvokeChannel,
  IpcScope,
  IpcSendActionOf,
  IpcSendChannel
} from '@types'

/** 定义 invoke 通道：参数与返回值类型全部由契约推导 */
export const defineInvokeAction = <C extends IpcInvokeChannel>(
  channel: C,
  scope: IpcScope,
  handle: IpcInvokeActionOf<C>['handle']
): IpcInvokeActionOf<C> => ({ mode: 'invoke', channel, scope, handle })

/** 定义 send 通道：参数类型全部由契约推导 */
export const defineSendAction = <C extends IpcSendChannel>(
  channel: C,
  scope: IpcScope,
  handle: IpcSendActionOf<C>['handle']
): IpcSendActionOf<C> => ({ mode: 'send', channel, scope, handle })

/** 按 action 上声明的 scope 自动分组，注册表无需再手动维护分组 */
export const collectIpcActions = (actions: AnyIpcAction[]): IpcActions => {
  const grouped: IpcActions = {
    global: { on: [], handle: [] },
    main: { on: [], handle: [] },
    settings: { on: [], handle: [] }
  }

  for (const action of actions) {
    if (action.mode === 'send') grouped[action.scope].on.push(action)
    else grouped[action.scope].handle.push(action)
  }

  return grouped
}

import { ForbiddenException, Injectable, ServiceUnavailableException } from '@nestjs/common';
import { MediaConfig } from './media.config.js';

export abstract class MediaStoreAccess { abstract assertOwner(storeId: string, authorization: string): Promise<void>; }

@Injectable()
export class CoreMediaStoreAccess extends MediaStoreAccess {
  constructor(private readonly config: MediaConfig) { super(); }
  async assertOwner(storeId: string, authorization: string): Promise<void> {
    // The existing core route checks StoreAccessGuard and hides other owners' stores.
    let response: Response;
    try {
      response = await fetch(`${this.config.coreUrl}/api/stores/${storeId}`, {
        headers: { Authorization: authorization }, signal: AbortSignal.timeout(5000), redirect: 'error',
      });
    } catch { throw new ServiceUnavailableException('Não foi possível confirmar a propriedade da loja'); }
    if ([401, 403, 404].includes(response.status)) throw new ForbiddenException('Loja não autorizada');
    if (!response.ok) throw new ServiceUnavailableException('Não foi possível confirmar a propriedade da loja');
    const store = await response.json() as { id?: string };
    if (store.id !== storeId) throw new ForbiddenException('Loja não autorizada');
  }
}

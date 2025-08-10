import {
  Entity,
  EntityEvent,
  EventPayloads,
  RigidBodyType,
  Audio,
  Vector3Like,
  QuaternionLike,
  World
} from 'hytopia';

import GamePlayerEntity from './GamePlayerEntity';

const COLLECTION_DISTANCE = 2;
const COIN_LIFETIME_MS = 30000; // 30 seconds before disappearing

export interface CoinEntityOptions {
  value?: number;
}

export default class CoinEntity extends Entity {
  public value: number;
  private _collectAudio: Audio;
  private _bobOffset = Math.random() * Math.PI * 2; // Random bob phase
  private _spawnTime: number;

  public constructor(options: CoinEntityOptions = {}) {
    super({
      name: 'Coin',
      modelUri: 'models/items/gold-ingot.gltf',
      modelScale: 0.5,
      rigidBodyOptions: {
        type: RigidBodyType.KINEMATIC // So it doesn't fall through the ground
      },
      tag: 'coin'
    });

    this.value = options.value || 1;
    this._spawnTime = performance.now();

    this._collectAudio = new Audio({
      attachedToEntity: this,
      uri: 'audio/sfx/coin-pickup.mp3',
      loop: false,
      volume: 0.3,
    });

    this.on(EntityEvent.TICK, this._onTick);
  }

  public override spawn(world: World, position: Vector3Like, rotation?: QuaternionLike): void {
    super.spawn(world, position, rotation);

    // Set golden tint
    this.setTintColor({ r: 255, g: 215, b: 0 });

    // Auto-despawn after lifetime
    setTimeout(() => {
      if (this.isSpawned) {
        this.despawn();
      }
    }, COIN_LIFETIME_MS);
  }

  public collect(player: GamePlayerEntity) {
    if (!this.isSpawned || !this.world) return;

    player.addCoins(this.value);
    this._collectAudio.play(this.world, true);
    this.despawn();
  }

  private _onTick = (payload: EventPayloads[EntityEvent.TICK]) => {
    if (!this.isSpawned || !this.world) return;

    const { tickDeltaMs } = payload;

    // Bobbing animation
    const time = performance.now() * 0.003;
    const bobHeight = Math.sin(time + this._bobOffset) * 0.1;
    this.setPosition({
      x: this.position.x,
      y: this.position.y + bobHeight * tickDeltaMs * 0.001,
      z: this.position.z
    });

    // Rotate slowly
    this.setRotation({
      x: 0,
      y: (time + this._bobOffset) * 0.5,
      z: 0,
      w: 1
    });

    // Check for nearby players to auto-collect
    const players = this.world.entityManager.getAllPlayerEntities();
    for (const playerEntity of players) {
      if (playerEntity instanceof GamePlayerEntity) {
        const distance = this._getDistanceTo(playerEntity);
        if (distance <= COLLECTION_DISTANCE) {
          this.collect(playerEntity);
          break;
        }
      }
    }
  }

  private _getDistanceTo(entity: Entity): number {
    const dx = entity.position.x - this.position.x;
    const dy = entity.position.y - this.position.y;
    const dz = entity.position.z - this.position.z;
    return Math.sqrt(dx * dx + dy * dy + dz * dz);
  }
}
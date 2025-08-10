import { Audio, GameServer, Vector3Like, World } from 'hytopia';
import type { Player } from 'hytopia';

import GamePlayerEntity from './GamePlayerEntity';
import CoinStackEntity from './CoinStackEntity';

const COIN_STACK_SPAWN_INTERVAL_MS = 15000; // 15 seconds between spawns
const MAX_COIN_STACKS = 8; // Maximum coin stacks on the map at once
const COIN_STACK_SPAWN_RADIUS = 25; // How far from spawn to place stacks

// Predefined spawn locations for coin stacks
const COIN_STACK_SPAWN_POINTS: Vector3Like[] = [
  { x: 10, y: 2, z: 10 },
  { x: -10, y: 2, z: 10 },
  { x: 10, y: 2, z: -10 },
  { x: -10, y: 2, z: -10 },
  { x: 0, y: 2, z: 15 },
  { x: 0, y: 2, z: -15 },
  { x: 15, y: 2, z: 0 },
  { x: -15, y: 2, z: 0 },
  { x: 20, y: 2, z: 20 },
  { x: -20, y: 2, z: 20 },
  { x: 20, y: 2, z: -20 },
  { x: -20, y: 2, z: -20 },
];

export default class GameManager {
  public static readonly instance = new GameManager();

  public world: World | undefined;
  private _coinStackSpawnTimeout: NodeJS.Timeout | undefined;
  private _backgroundAudio: Audio;

  public constructor() {
    this._backgroundAudio = new Audio({
      uri: 'audio/music/peaceful-background.mp3',
      loop: true,
      volume: 0.3,
    });
  }

  public setupGame(world: World) {
    this.world = world;

    // Start background music
    this._backgroundAudio.play(world);

    // Spawn initial coin stacks
    this._spawnInitialCoinStacks();

    // Start the coin stack spawning loop
    this._startCoinStackSpawning();

    console.log('Pet game initialized!');
  }

  public spawnPlayerEntity(player: Player) {
    if (!this.world) return;

    const playerEntity = new GamePlayerEntity(player);
    
    // Spawn player at center with some random offset
    const spawnPosition = {
      x: -2 + Math.random() * 4,
      y: 2,
      z: -2 + Math.random() * 4
    };
    
    playerEntity.spawn(this.world, spawnPosition);
    player.camera.setAttachedToEntity(playerEntity);

    console.log(`Player ${player.username} spawned with pet`);
  }

  public cleanupPlayer(player: Player) {
    if (!this.world) return;

    // Despawn player entities
    this.world.entityManager.getPlayerEntitiesByPlayer(player).forEach(entity => {
      if (entity instanceof GamePlayerEntity) {
        // Also despawn the pet
        entity.pet.despawn();
      }
      entity.despawn();
    });

    console.log(`Player ${player.username} cleaned up`);
  }

  private _spawnInitialCoinStacks() {
    if (!this.world) return;

    // Spawn 4 initial coin stacks
    for (let i = 0; i < 4; i++) {
      this._spawnCoinStack();
    }
  }

  private _startCoinStackSpawning() {
    if (!this.world) return;

    clearTimeout(this._coinStackSpawnTimeout);

    this._coinStackSpawnTimeout = setTimeout(() => {
      this._spawnCoinStackIfNeeded();
      this._startCoinStackSpawning(); // Continue the loop
    }, COIN_STACK_SPAWN_INTERVAL_MS);
  }

  private _spawnCoinStackIfNeeded() {
    if (!this.world) return;

    // Count existing coin stacks
    const existingStacks = this.world.entityManager.getEntitiesByTag('coin-stack');
    
    if (existingStacks.length < MAX_COIN_STACKS) {
      this._spawnCoinStack();
    }
  }

  private _spawnCoinStack() {
    if (!this.world) return;

    // Choose a random spawn point that's not too close to existing stacks
    let spawnPosition: Vector3Like;
    let attempts = 0;
    const maxAttempts = 10;

    do {
      spawnPosition = this._getRandomSpawnPosition();
      attempts++;
    } while (attempts < maxAttempts && this._isPositionTooCloseToExistingStacks(spawnPosition));

    // Create coin stack with random properties
    const coinStack = new CoinStackEntity({
      health: 50 + Math.random() * 100, // 50-150 health
      coinValue: Math.floor(1 + Math.random() * 3), // 1-3 coin value
      coinCount: Math.floor(5 + Math.random() * 10) // 5-15 coins
    });

    coinStack.spawn(this.world, spawnPosition);

    // Broadcast spawn notification to all players
    GameServer.instance.playerManager.getConnectedPlayersByWorld(this.world).forEach(player => {
      player.ui.sendData({
        type: 'notification',
        message: 'A new coin stack has appeared!',
        duration: 3000
      });
    });

    console.log(`Spawned coin stack at position:`, spawnPosition);
  }

  private _getRandomSpawnPosition(): Vector3Like {
    // 70% chance to use predefined spawn points, 30% chance for random
    if (Math.random() < 0.7 && COIN_STACK_SPAWN_POINTS.length > 0) {
      return COIN_STACK_SPAWN_POINTS[Math.floor(Math.random() * COIN_STACK_SPAWN_POINTS.length)];
    } else {
      // Generate random position within spawn radius
      const angle = Math.random() * Math.PI * 2;
      const distance = 5 + Math.random() * COIN_STACK_SPAWN_RADIUS;
      
      return {
        x: Math.cos(angle) * distance,
        y: 2,
        z: Math.sin(angle) * distance
      };
    }
  }

  private _isPositionTooCloseToExistingStacks(position: Vector3Like): boolean {
    if (!this.world) return false;

    const existingStacks = this.world.entityManager.getEntitiesByTag('coin-stack');
    const minDistance = 5; // Minimum distance between stacks

    for (const stack of existingStacks) {
      const distance = this._getDistance(position, stack.position);
      if (distance < minDistance) {
        return true;
      }
    }

    return false;
  }

  private _getDistance(pos1: Vector3Like, pos2: Vector3Like): number {
    const dx = pos1.x - pos2.x;
    const dy = pos1.y - pos2.y;
    const dz = pos1.z - pos2.z;
    return Math.sqrt(dx * dx + dy * dy + dz * dz);
  }

  public stopGame() {
    clearTimeout(this._coinStackSpawnTimeout);
    
    if (this.world) {
      // Clean up all entities
      this.world.entityManager.getEntitiesByTag('coin-stack').forEach(entity => entity.despawn());
      this.world.entityManager.getEntitiesByTag('coin').forEach(entity => entity.despawn());
      this.world.entityManager.getEntitiesByTag('pet').forEach(entity => entity.despawn());
    }

    console.log('Game stopped and cleaned up');
  }
}
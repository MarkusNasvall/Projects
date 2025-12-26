using System.Collections;
using System.Collections.Generic;
using UnityEngine;
using System;


public class EnemySpawner : MonoBehaviour {
    // Start is called before the first frame update
    public GameObject enemyPrefab;
    private float spawnCounter;
    public int maxEnemies = 5; // Maximum number of objects that can be spawned
    public int currentEnemies = 0; // Current number of objects spawned
    public static event Action OnEnemyDestroyed;


    public void EnemyDestroyed()
    {
        currentEnemies--;
        // Optionally, trigger any additional logic here
    }


    // Assuming EnemySpawner code from previous suggestions
    void Update()
    {
        Vector3 randomSpawnPosition = new Vector3(UnityEngine.Random.Range(-22, 27), 1, UnityEngine.Random.Range(-21, 28));
        spawnCounter += Time.deltaTime;
        if (spawnCounter > 2 && currentEnemies < maxEnemies)
        {
            spawnCounter = 0;
            GameObject enemy = Instantiate(enemyPrefab, randomSpawnPosition, Quaternion.identity);
            currentEnemies++;

            // Subscribe to the enemy's onDeath event
            enemy.GetComponent<HealthComponent>().onDeath.AddListener(EnemyDestroyed);
        }
    }


}

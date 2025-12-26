using System.Collections;
using System.Collections.Generic;
using UnityEngine;

public class Homing : MonoBehaviour
{
    private List<Transform> targets = new List<Transform>();
    private Transform target; // Current target
    public float speed;

    // Start is called before the first frame update
    void Start()
    {
        GameObject[] enemies = GameObject.FindGameObjectsWithTag("Enemy");
        foreach (GameObject enemy in enemies)
        {
            targets.Add(enemy.transform);
        }
    }

    // Update is called once per frame
    void Update()
    {
        // Update current target
        UpdateTarget();

        // Move towards the current target if it exists
        if (target != null)
        {
            float distance = Vector3.Distance(target.position, transform.position);
            if (distance < 5)
            {
                transform.position = Vector3.MoveTowards(transform.position, target.position, speed * Time.deltaTime);
                if (target != null)
                { // Check again, as it might have been destroyed during MoveTowards
                    transform.LookAt(target);
                }
            }
        }
    }

    // Update current target
    void UpdateTarget()
    {
        targets.RemoveAll(item => item == null); // Remove all destroyed objects from the list

        if (targets.Count == 0)
        {
            target = null;
            return;
        }

        float closestDistance = Mathf.Infinity;
        Transform closestTarget = null;
        foreach (Transform enemy in targets)
        {
            if (enemy != null)
            { // Check if the enemy reference is not null
                float distance = Vector3.Distance(enemy.position, transform.position);
                if (distance < closestDistance)
                {
                    closestDistance = distance;
                    closestTarget = enemy;
                }
            }
        }
        target = closestTarget; // Only update the target if we found a valid one
    }

}